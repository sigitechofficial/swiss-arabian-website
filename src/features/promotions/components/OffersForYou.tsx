"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopHasOwnText, useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { dir as textDirection, type ShopLocale } from "@/lib/i18n/locales";
import { useEffect, useId, useState, type RefObject } from "react";
import { ContentModal } from "@/components/ui/ContentModal";
import { OfferGlyph } from "./OfferGlyph";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { formatMoney } from "@/lib/format/money";
import type { CatalogProduct } from "@/features/catalog/constants/catalogProducts";
import { usePromotionDiscovery } from "../hooks/usePromotionDiscovery";
import { useOfferSpendProgress } from "../hooks/useOfferSpendProgress";
import type { OfferIcon, PdpOffer } from "../types/offerVoucher";
import {
  mapDiscoveryOffers,
  offerStamp,
  offersLedByProduct,
  voucherSubline,
} from "../utils/offerVoucher";
import { OtherOffersLine } from "./OtherOffersLine";

export function OffersForYou({
  product,
  quantity,
  open,
  onOpenChange,
  openerRef,
}: {
  product: CatalogProduct;
  quantity: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  openerRef: RefObject<HTMLElement | null>;
}) {
  const query = usePromotionDiscovery(product.id ? [product.id] : []);
  const discovery = query.data;
  const t = useShopCopy();
  const locale = useShopLocale();
  const marketZone = useMarketTimeZone();
  const hasOwn = useShopHasOwnText();
  const hasOffers = Boolean(discovery?.offers.length);
  // The server measures each spend goal on the shopper's bag plus this product (UAE-G448).
  const spend = useOfferSpendProgress(product.sku, Math.max(1, quantity), hasOffers);
  const offers = discovery
    ? mapDiscoveryOffers(
        offersLedByProduct(discovery.offers, discovery.productBadges, product.id),
        t,
        { timeZone: discovery.timeZone ?? marketZone, locale, hasOwn },
        { progress: spend.data ?? [], fmt: (amount, currency) => formatMoney(amount, currency) },
      )
    : [];
  if (!offers.length) return null;

  return (
    <>
      <OfferVoucher
        offers={offers}
        locale={locale}
        onOpen={(trigger) => {
          openerRef.current = trigger;
          onOpenChange(true);
        }}
      />
      {open ? (
        <OffersDialog
          offers={offers}
          locale={locale}
          product={product}
          onClose={() => {
            onOpenChange(false);
            openerRef.current?.focus();
          }}
        />
      ) : null}
    </>
  );
}

function OfferVoucher({
  offers,
  locale,
  onOpen,
}: {
  offers: PdpOffer[];
  locale: ShopLocale;
  onOpen: (trigger: HTMLButtonElement) => void;
}) {
  const titleId = useId();
  const subId = useId();
  const first = offers[0];
  const headline =
    first.headline || (typeof first.title === "string" ? first.title : "");
  const t = useShopCopy();
  const subline = voucherSubline(offers, t);
  const stamp = offerStamp(offers);
  const countLabel = t("promo.offerCount", { count: offers.length });

  return (
    <button
      type="button"
      dir={textDirection(locale)}
      className="offer-voucher group flex w-full cursor-pointer overflow-hidden rounded-xl border border-[#E8D5B0] bg-[#FFF8EC] text-start"
      aria-haspopup="dialog"
      aria-controls="pdp-offers-dialog"
      aria-describedby={`${titleId} ${subId}`}
      onClick={(event) => onOpen(event.currentTarget)}
    >
      <span className="grid w-[5.25rem] shrink-0 place-items-center bg-[#8A4332] px-2 py-2 text-[#FFF8EC] max-[420px]:w-[4.25rem]">
        <span className="grid justify-items-center gap-0">
          {stamp?.upTo ? (
            <span className="text-caption font-bold tracking-[0.14em] uppercase">
              {t("promo.upTo")}
            </span>
          ) : null}
          <span className="font-[family-name:var(--font-display)] text-title-lg leading-none max-[420px]:text-title-sm">
            {stamp ? `${stamp.percent}%` : offers.length}
          </span>
          <span className="text-caption font-bold tracking-[0.12em] uppercase">
            {stamp ? t("promo.off") : t("promo.offerWord", { count: offers.length })}
          </span>
        </span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 border-s border-dashed border-[#E8D5B0] px-3 py-2">
        <span className="flex items-center justify-between gap-2">
          <span className="text-caption font-bold tracking-[0.14em] text-[#8A4332] uppercase">
            {t("promo.forYou")}
          </span>
          <span className="inline-flex min-h-6 items-center rounded-full border border-[#8A4332]/70 px-2 text-caption font-semibold text-[#8A4332]">
            {countLabel}
          </span>
        </span>
        <span
          id={titleId}
          className="font-[family-name:var(--font-display)] text-body leading-tight text-[#211B17] [overflow-wrap:anywhere]"
        >
          {/* The whole name, wrapped (QA-92 at 375), in its own direction (QA-97). */}
          <bdi>{headline}</bdi>
        </span>
        {subline ? (
          <OtherOffersLine
            id={subId}
            subline={subline}
            className="text-caption leading-snug text-[#5F534A]"
          />
        ) : (
          <span id={subId} className="sr-only">
            {countLabel}
          </span>
        )}
        <span className="mt-0.5 inline-flex items-center gap-1 text-caption font-bold tracking-[0.08em] text-[#8A4332] uppercase">
          {t("promo.viewAll")}
          <svg
            viewBox="0 0 20 20"
            className="size-3.5 rtl:-scale-x-100"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M7 4.5 12.5 10 7 15.5"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </span>
    </button>
  );
}

function OffersDialog({
  offers,
  locale,
  product,
  onClose,
}: {
  offers: PdpOffer[];
  locale: ShopLocale;
  product: CatalogProduct;
  onClose: () => void;
}) {
  const t = useShopCopy();
  const titleId = useId();
  const [toast, setToast] = useState("");
  const stamp = offerStamp(offers);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const requestClose = onClose;

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setToast(t("promo.codeCopied", { code }));
    } catch {
      setToast(t("promo.copyFailed"));
    }
  };

  // The site's one content modal (owner 2026-12-12): the shared behaviour (Back closes, focus
  // returns) and each brand's look; the offer stamp header takes the brand's accent.
  return (
    <ContentModal onClose={requestClose} label={t("promo.waysToSave", { count: offers.length })} size="md" closeLabel={t("promo.close")} bare>
      <div
        id="pdp-offers-dialog"
        dir={textDirection(locale)}
        aria-labelledby={titleId}
        className="relative flex min-h-0 flex-col"
        onClick={(event) => {
          const link = (event.target as HTMLElement).closest("a[href]");
          if (link instanceof HTMLAnchorElement && (link.getAttribute("href") ?? "").startsWith("#")) requestClose();
        }}
      >
        <header className="relative bg-[var(--brand-accent)] px-5 pt-5 pb-4 text-[var(--brand-on-accent)]">
          {/* Three calm rows (owner 2026-12-13: the stamp, eyebrow, count and product fought for
              the width at 375). Only the first row sits beside the close button; the count takes
              the full width with the best saving as a seal at its end, then the product on one line. */}
          <p className="m-0 min-h-11 pe-14 text-caption leading-[44px] font-bold tracking-[0.16em] uppercase">{t("promo.forYou")}</p>
          <div className="-mt-1 flex items-center justify-between gap-3">
            <h2
              id={titleId}
              className="m-0 min-w-0 font-[family-name:var(--font-display)] text-title-lg leading-tight max-[480px]:text-title"
            >
              {t("promo.waysToSave", { count: offers.length })}
            </h2>
            <span className="inline-flex shrink-0 items-center rounded-full bg-[var(--brand-on-accent)] px-2.5 py-1.5 font-[family-name:var(--brand-font-heading,var(--font-display))] text-caption leading-none font-semibold whitespace-nowrap text-[var(--brand-accent)]">
              {stamp
                ? t(stamp.upTo ? "promo.upToPercentOff" : "promo.percentOff", { percent: stamp.percent })
                : t("promo.offerCount", { count: offers.length })}
            </span>
          </div>
          <p className="m-0 mt-1 truncate text-label opacity-85" title={product.title}>
            {t("promo.onProduct", { title: titleWords(product.title) })}
          </p>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 bottom-0 border-b border-dashed border-current opacity-80"
          />
        </header>
        <ul className="sa-quiet-scroll m-0 min-h-0 flex-1 list-none overflow-y-auto p-0">
          {offers.map((offer, index) => (
            <OfferRow
              key={offer.id}
              offer={offer}
              index={index}
              onCopy={(code) => void copyCode(code)}
            />
          ))}
        </ul>
        {toast ? (
          <p
            className="pointer-events-none absolute inset-x-0 bottom-4 z-10 mx-auto w-fit rounded-full bg-[var(--brand-ink)] px-3 py-2 text-caption text-[var(--brand-surface)]"
            role="status"
          >
            {toast}
          </p>
        ) : null}
      </div>
    </ContentModal>
  );
}

/** Each offer kind's icon well, shared by the offers sheet and the bag's goals (one look). */
export const iconWell: Record<OfferIcon, string> = {
  bundle: "bg-[#F6E1D6] text-[#8A4332]",
  gift: "bg-[#F1DFB8] text-[#8A4332]",
  delivery: "bg-[#E7D3C4] text-[#8A4332]",
  star: "bg-[#F3E2B8] text-[#8A4332]",
  card: "bg-[#EFE4D4] text-[#5C4033]",
  bank: "bg-[#E7DDD2] text-[#5C4033]",
  clock: "bg-[#F6E1D6] text-[#8A4332]",
  tag: "bg-[#F6E1D6] text-[#8A4332]",
  // The newer kinds take the brand's accent from its tokens (tester 2026-12-13).
  tiers: "bg-[color-mix(in_srgb,var(--brand-accent)_14%,transparent)] text-[var(--brand-accent)]",
  code: "bg-[color-mix(in_srgb,var(--brand-accent)_10%,transparent)] text-[var(--brand-accent)]",
};

function OfferActionArrow() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="size-3.5 transition-transform group-hover/action:translate-x-0.5 rtl:group-hover/action:-translate-x-0.5 rtl:-scale-x-100"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M7 4.5 12.5 10 7 15.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function OfferRow({
  offer,
  index,
  onCopy,
}: {
  offer: PdpOffer;
  index: number;
  onCopy: (code: string) => void;
}) {
  const { title, text, progress } = offer;
  const percent = progress
    ? Math.round((progress.value / progress.max) * 100)
    : 0;
  const addedPercent =
    progress?.withProduct != null
      ? Math.max(0, Math.min(100, Math.round((progress.withProduct / progress.max) * 100)) - percent)
      : 0;
  const actionClass =
    "mt-2.5 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#8A4332]/35 bg-white/70 px-3 text-caption font-bold tracking-[0.08em] text-[#8A4332] uppercase no-underline transition-colors hover:border-[#8A4332] hover:bg-[#8A4332] hover:text-white";
  return (
    <li
      className={`offer-row border-b border-dashed border-[#E8D5B0] px-5 py-3.5 transition-colors duration-200 last:border-b-0 hover:bg-[#F6E1D6]/75 ${index % 2 === 1 ? "bg-[#F8EDE0]" : "bg-transparent"}`}
      style={{ animationDelay: `${Math.min(index, 10) * 45}ms` }}
    >
      <div className="flex items-start gap-3">
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-full ${iconWell[offer.icon]}`}
        >
          <OfferGlyph icon={offer.icon} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="m-0 text-caption font-bold tracking-[0.12em] text-[#8A4332] uppercase">
            {offer.tag}
          </p>
          <p className="m-0 mt-0.5 text-body font-semibold text-[#211B17]">
            {title}
          </p>
          {text ? (
            <p className="m-0 mt-1 text-label leading-snug text-[#5F534A]">
              {text}
            </p>
          ) : null}
          {offer.ends ? (
            <p className="m-0 mt-1 text-caption font-semibold text-[#8A4332]">
              {offer.ends}
            </p>
          ) : null}
          {progress ? (
            <div className="mt-2">
              <div
                className="flex h-1.5 overflow-hidden rounded-full bg-[#F1DFB8]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={progress.max}
                aria-valuenow={Math.round(progress.value)}
                aria-label={progress.label}
              >
                <div
                  className="h-full bg-[#8A4332]"
                  style={{ width: `${percent}%` }}
                />
                {addedPercent > 0 ? (
                  // What this product adds: lighter, after the bag's own part.
                  <div className="h-full bg-copper/40" data-with-product="" style={{ width: `${addedPercent}%` }} />
                ) : null}
              </div>
              <p className="m-0 mt-1 text-caption text-[#5F534A]">
                {progress.label}
              </p>
            </div>
          ) : null}
          {offer.action && "href" in offer.action ? (
            <LocaleLink
              className={`group/action ${actionClass}`}
              href={offer.action.href}
            >
              {offer.action.label}
              <OfferActionArrow />
            </LocaleLink>
          ) : null}
          {offer.action && "copy" in offer.action ? (
            <button
              type="button"
              className={`group/action cursor-pointer border-0 ${actionClass}`}
              onClick={() =>
                onCopy(
                  offer.action && "copy" in offer.action
                    ? offer.action.copy
                    : "",
                )
              }
            >
              {offer.action.label}
              <OfferActionArrow />
            </button>
          ) : null}
        </div>
      </div>
    </li>
  );
}

