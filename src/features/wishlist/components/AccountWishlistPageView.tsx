"use client";

import { Heart } from "lucide-react";
import { PageLoading } from "@/components/ui";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { AccountPageShell } from "@/features/account/components/AccountPageShell";
import { AccountPageTitle } from "@/features/account/components/AccountPageTitle";
import { accountContainer } from "@/features/account/constants/accountLayout";
import { AccountEmptyBlock } from "@/features/account/components/AccountEmptyBlock";
import { CatalogProductCard } from "@/features/catalog/components/catalog/CatalogProductCard";
import { CatalogPagination } from "@/features/catalog/components/CatalogPagination";
import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import { useAccountWishlist } from "../hooks/useAccountWishlist";
import { useCardOffers } from "@/features/promotions/hooks/useCardOffers";
import { WishlistHeartButton } from "./WishlistHeartButton";
import { wishlistBand, wishlistGrid } from "@/styles/shopChrome";
import { tapArea } from "@/styles/tapArea";
import { BusyLabel } from "@/components/ui/BusyContent";
import { photoCorner } from "@/styles/productCard";

type AccountWishlistPageViewProps = {
  title: string;
};

export function AccountWishlistPageView({ title }: AccountWishlistPageViewProps) {
  const { data, items, isLoading, isError, error, refetch, isFetching, page, total, totalPages, cards, confirmClear, setConfirmClear, clear } =
    useAccountWishlist();
  const t = useShopCopy();
  // Gap 37: saved items show the same offer line and promo price as the collection grid.
  const cardOffer = useCardOffers((items ?? []).map((item) => item.productId));
  // One saved list (UAE-G917: /account/saved now goes here).
  const listPath = "/account/wishlist";

  return (
    <AccountPageShell>
      <AccountPageTitle
        title={title}
        // Empty: the block below says it once (no subtitle repeating it).
        subtitle={total > 0 ? t("wishlist.count", { count: total }) : undefined}
      />

      <div className={`${accountContainer} pb-16`}>
        {isLoading && !data ? (
          <PageLoading shape="grid" label={t("loadingLabel.savedItems")} />
        ) : isError ? (
          <div className="rounded-lg border border-sa-border bg-section-soft px-6 py-10">
            <p className="text-label text-sa-secondary">
              {getUserFacingErrorMessage(error)}
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className={`${tapArea} mt-4 text-caption font-semibold text-terra hover:underline`}
            >
              {t("tryAgain")}
            </button>
          </div>
        ) : !items?.length && total === 0 ? (
          <AccountEmptyBlock
            icon={Heart}
            title={t("wishlist.empty")}
            text={t("wishlist.emptyText")}
            action={{ label: t("account.shopFragrances"), href: "/products" }}
          />
        ) : !items?.length ? (
          <div className="rounded-lg border border-sa-border bg-section-soft px-6 py-10">
            <p className="text-label text-sa-secondary">
              {t("wishlist.hiddenPage")}
            </p>
            {totalPages > 1 ? (
              <CatalogPagination
                page={page}
                totalPages={totalPages}
                total={total}
                hrefForPage={(nextPage) =>
                  nextPage <= 1 ? listPath : `${listPath}?page=${nextPage}`
                }
              />
            ) : null}
          </div>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap items-center justify-end gap-3">
              {confirmClear ? (
                <div className="flex flex-wrap items-center gap-3 text-caption">
                  <span className="text-sa-secondary">
                    {t("wishlist.clearConfirm")}
                  </span>
                  <button
                    aria-busy={Boolean(clear.isPending) || undefined}
                    type="button"
                    disabled={clear.isPending}
                    onClick={() => {
                      void clear.unwrap().finally(() => setConfirmClear(false));
                    }}
                    className={`${tapArea} cursor-pointer font-semibold text-terra hover:underline disabled:opacity-50`}
                  >
                    <BusyLabel busy={Boolean(clear.isPending)} status={t("wishlist.removing")}>{t("wishlist.yesClear")}</BusyLabel>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="cursor-pointer font-semibold text-sa-muted hover:text-sa-primary"
                  >
                    {t("account.cancel")}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="cursor-pointer text-caption font-semibold uppercase tracking-[0.08em] text-sa-muted hover:text-terra"
                >
                  {t("wishlist.clearAll")}
                </button>
              )}
            </div>

            <div className={wishlistBand}>
                <ul className={wishlistGrid} role="list" aria-busy={isFetching}>
                  {cards.map(({ item, card }) => {
                    const heart = (
                      <WishlistHeartButton productId={item.productId} productName={card?.title ?? item.product?.name ?? undefined} />
                    );
                    if (!card) {
                      return (
                        <li
                          key={item.productId}
                          className={`flex min-h-[280px] flex-col justify-between ${photoCorner} border border-sa-border bg-section-soft p-4`}
                        >
                          <p className="text-label font-medium text-sa-primary">
                            {item.product?.name || t("wishlist.unavailableProduct")}
                          </p>
                          <p className="mt-2 text-caption text-sa-muted">
                            {t("wishlist.hiddenItem")}
                          </p>
                          <div className="mt-4 self-end">{heart}</div>
                        </li>
                      );
                    }
                    const unavailable = item.product?.isSellable === false || card.price == null;
                    return (
                      <CatalogProductCard
                        key={item.productId}
                        product={card}
                        action={heart}
                        hideAdd={unavailable}
                        note={unavailable ? t("wishlist.currentlyUnavailable") : undefined}
                        {...cardOffer(item.productId)}
                      />
                    );
                  })}
                </ul>
            </div>

            {totalPages > 1 ? (
              <CatalogPagination
                page={page}
                totalPages={totalPages}
                total={total}
                hrefForPage={(nextPage) =>
                  nextPage <= 1 ? listPath : `${listPath}?page=${nextPage}`
                }
              />
            ) : null}
          </>
        )}
      </div>
    </AccountPageShell>
  );
}
