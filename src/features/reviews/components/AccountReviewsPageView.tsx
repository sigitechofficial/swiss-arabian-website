"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import Image from "next/image";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { intlLocale } from "@/lib/i18n/locales";
import type { MessageKey } from "@/lib/i18n/messages";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useMemo, useState } from "react";
import { PageLoading } from "@/components/ui";
import { toast } from "@/components/ui/Toaster";
import { AccountPageShell } from "@/features/account/components/AccountPageShell";
import { AccountPageTitle } from "@/features/account/components/AccountPageTitle";
import {
  AccountStatusPill,
  type AccountStatusTone,
} from "@/features/account/components/AccountStatus";
import { accountBtnGhost } from "@/features/account/constants/accountForm";
import { accountContainer } from "@/features/account/constants/accountLayout";
import { AccountEmptyBlock } from "@/features/account/components/AccountEmptyBlock";
import { accountBlock, accountChip } from "@/styles/accountChrome";
import { Star } from "lucide-react";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import { useMyReviewsFeed } from "../hooks/useProductReviews";
import { useReviewMutations } from "../hooks/useReviewMutations";
import type { StorefrontCustomerReviewView } from "../types/reviews";
import { ReviewWriteForm } from "./ReviewWriteForm";
import { StarRating } from "./StarRating";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { formatMarketDate } from "@/lib/format/marketDate";

const FILTERS: { value: string | null; label: MessageKey }[] = [
  { value: null, label: "payments.filter.all" },
  { value: "PENDING", label: "myReviews.status.PENDING" },
  { value: "APPROVED", label: "myReviews.status.APPROVED" },
  { value: "REJECTED", label: "myReviews.status.REJECTED" },
];

function statusTone(status: string): AccountStatusTone {
  switch (status) {
    case "APPROVED":
      return "success";
    case "PENDING":
      return "warning";
    case "REJECTED":
    case "DELETED":
      return "danger";
    default:
      return "muted";
  }
}

const STATUS_LABEL: Record<string, MessageKey> = {
  PENDING: "myReviews.status.PENDING",
  APPROVED: "myReviews.status.APPROVED",
  REJECTED: "myReviews.status.REJECTED",
  HIDDEN: "myReviews.status.HIDDEN",
  DELETED: "myReviews.status.DELETED",
};

function formatReviewDate(iso: string, locale: string, timeZone: string): string {
  // English: the page's British format, never the device's locale (server and browser agree).
  return formatMarketDate(iso, locale === "en" ? "en-GB" : intlLocale(locale), timeZone, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function AccountReviewsPageView() {
  const t = useShopCopy();
  const [status, setStatus] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const feed = useMyReviewsFeed(status);
  const { remove } = useReviewMutations();

  const items = useMemo(
    () => feed.data?.pages.flatMap((page) => page.items) ?? [],
    [feed.data],
  );

  const emptyCopy = useMemo(() => {
    if (status === "PENDING") return t("myReviews.emptyPending");
    if (status === "APPROVED") return t("myReviews.emptyApproved");
    if (status === "REJECTED") return t("myReviews.emptyRejected");
    return t("myReviews.empty");
  }, [status, t]);

  return (
    <AccountPageShell>
      <AccountPageTitle
        title={t("pages.title.reviews")}
        subtitle={t("myReviews.subtitle")}
      />

      <div className={`${accountContainer} pb-16`}>
        {/* Filters only once there is something to filter (owner, 2027-01-01). */}
        {status === null && items.length === 0 && !feed.isLoading ? null : (
        <div className="mb-4 flex flex-wrap gap-2">
          {FILTERS.map((filter) => {
            const active = status === filter.value;
            return (
              <button
                key={filter.label}
                type="button"
                onClick={() => {
                  setStatus(filter.value);
                  setEditingId(null);
                }}
                aria-pressed={active}
                className={accountChip}
              >
                {t(filter.label)}
              </button>
            );
          })}
        </div>
        )}

        {feed.isLoading && items.length === 0 ? (
          <PageLoading shape="list" label={t("myReviews.loading")} />
        ) : feed.isError && items.length === 0 ? (
          <p className="text-body-sm text-sa-secondary">
            {t("myReviews.loadFailed")}
          </p>
        ) : items.length === 0 ? (
          <AccountEmptyBlock icon={Star} title={emptyCopy} />
        ) : (
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {items.map((review) => (
              <li
                key={review.reviewId}
                className={accountBlock}
              >
                <AccountReviewCard
                  review={review}
                  editing={editingId === review.reviewId}
                  deleting={remove.isPending}
                  onEdit={() => setEditingId(review.reviewId)}
                  onCancelEdit={() => setEditingId(null)}
                  onSaved={() => setEditingId(null)}
                  onDelete={async () => {
                    if (
                      !window.confirm(
                        t("myReviews.removeConfirm"),
                      )
                    ) {
                      return;
                    }
                    try {
                      await remove.unwrap(review.reviewId);
                      toast(t("myReviews.removed"), "success");
                      setEditingId(null);
                    } catch (error) {
                      toast(getUserFacingErrorMessage(error), "error");
                    }
                  }}
                />
              </li>
            ))}
          </ul>
        )}

        {feed.hasNextPage ? (
          <button
            type="button"
            className={`${accountBtnGhost} mt-6`}
            disabled={feed.isFetchingNextPage}
            onClick={() => void feed.fetchNextPage()}
          >
            {feed.isFetchingNextPage ? t("loadingLabel.page") : t("myReviews.loadMore")}
          </button>
        ) : null}
      </div>
    </AccountPageShell>
  );
}

function AccountReviewCard({
  review,
  editing,
  deleting,
  onEdit,
  onCancelEdit,
  onSaved,
  onDelete,
}: {
  review: StorefrontCustomerReviewView;
  editing: boolean;
  deleting: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onSaved: () => void;
  onDelete: () => void;
}) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const name = review.product?.name || t("myReviews.product");
  const slug = review.product?.slug;
  const image = resolveCatalogImageUrl(review.product?.image);
  const date = formatReviewDate(review.updatedAt || review.createdAt, locale, timeZone);

  return (
    <article>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {image ? (
          <div className="relative size-[72px] shrink-0 overflow-hidden border border-sa-border bg-section-soft">
            <Image
              src={image}
              alt=""
              fill
              className="object-cover"
              sizes="72px"
              unoptimized
            />
          </div>
        ) : null}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {slug ? (
              <LocaleLink
                href={`/products/${slug}`}
                className="text-body font-semibold text-sa-primary"
              >
                {titleWords(name)}
              </LocaleLink>
            ) : (
              <p className="text-body font-semibold text-sa-primary">{titleWords(name)}</p>
            )}
            <AccountStatusPill
              label={STATUS_LABEL[review.status] ? t(STATUS_LABEL[review.status]) : review.status}
              tone={statusTone(review.status)}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <StarRating value={review.rating} readOnly size={14} />
            {date ? (
              <span className="text-caption text-sa-muted">{date}</span>
            ) : null}
            {review.verifiedPurchase ? (
              <span className="text-caption font-semibold text-terra">
                {t("myReviews.verified")}
              </span>
            ) : null}
          </div>
          {review.status === "PENDING" ? (
            <p className="mt-2 text-label text-sa-secondary">
              {t("myReviews.waiting")}
            </p>
          ) : null}
          {review.status === "REJECTED" || review.status === "HIDDEN" ? (
            <p className="mt-2 text-label text-sa-secondary">
              {t("myReviews.notShown")}
            </p>
          ) : null}
        </div>
      </div>

      {editing ? (
        <div className="mt-5">
          <ReviewWriteForm
            productId={review.productId}
            variantId={review.variantId ?? undefined}
            existing={review}
            onCancel={onCancelEdit}
            onSubmitted={onSaved}
          />
        </div>
      ) : (
        <>
          {review.title ? (
            <h3 className="mt-4 text-body-sm font-medium text-sa-primary">
              {review.title}
            </h3>
          ) : null}
          {review.body ? (
            <p className="mt-2 whitespace-pre-line text-body-sm leading-relaxed text-sa-secondary">
              {review.body}
            </p>
          ) : null}
          {review.reply ? (
            <div className="mt-3 rounded-e-md border-s-2 border-copper bg-[#fffdf8] px-3 py-2 text-label leading-relaxed text-sa-secondary">
              <span className="mb-0.5 block text-caption font-semibold tracking-[0.1em] text-sa-primary uppercase">
                {t("myReviews.replied")}
              </span>
              {review.reply.text}
            </div>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-3">
            {/* Named after the product (UAE-G903: one Edit / Delete pair per review). */}
            <button type="button" className={accountBtnGhost} onClick={onEdit} aria-label={t("myReviews.editNamed", { name })}>
              {t("account.edit")}
            </button>
            <button
              type="button"
              className="inline-flex h-11 items-center justify-center rounded-md px-4 text-label font-semibold text-[#b4483f] hover:underline disabled:opacity-50"
              onClick={onDelete}
              disabled={deleting}
              aria-label={t("myReviews.deleteNamed", { name })}
            >
              {t("myReviews.delete")}
            </button>
          </div>
        </>
      )}
    </article>
  );
}
