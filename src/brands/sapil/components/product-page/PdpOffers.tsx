"use client";

import { useEffect, useState } from "react";
import type { CatalogProduct } from "@/features/catalog/constants/catalogProducts";
import { usePromotionDiscovery } from "@/features/promotions/hooks/usePromotionDiscovery";
import { useOfferSpendProgress } from "@/features/promotions/hooks/useOfferSpendProgress";
import type {
  OfferIcon,
  PdpOffer,
} from "@/features/promotions/types/offerVoucher";
import { OfferGlyph } from "@/features/promotions/components/OfferGlyph";
import {
  mapDiscoveryOffers,
  offerStamp,
  offersLedByProduct,
  ruleUnderName,
  voucherSubline,
} from "@/features/promotions/utils/offerVoucher";
import { OtherOffersLine } from "@/features/promotions/components/OtherOffersLine";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopHasOwnText, useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Dialog, cx } from "../../ui";
import { SapilLocaleLink } from "../product/SapilLocaleLink";
import { formatSapilPrice } from "../shared/money";

/**
 * "Offers for you" on the product page: the campaigns this product is part of
 * (bundles, free delivery, codes …), from the same promotion discovery as
 * Swiss Arabian, drawn in v9: a card under the buy row that opens a dialog with
 * every offer, its progress at the current quantity, and its link or code.
 * Nothing when the product has no offer.
 */
export function PdpOffers({
  product,
  quantity,
}: {
  product: CatalogProduct;
  quantity: number;
}) {
  const t = useSapilCopy();
  const shop = useShopCopy();
  const query = usePromotionDiscovery(product.id ? [product.id] : []);
  const [open, setOpen] = useState(false);
  const locale = useShopLocale();
  const marketZone = useMarketTimeZone();
  const hasOwn = useShopHasOwnText();
  // The server measures each spend goal on the shopper's bag plus this product (UAE-G448).
  const spend = useOfferSpendProgress(
    product.sku,
    Math.max(1, quantity),
    Boolean(query.data?.offers.length),
  );
  const offers = query.data
    ? mapDiscoveryOffers(
        offersLedByProduct(
          query.data.offers,
          query.data.productBadges,
          product.id,
        ),
        shop,
        { timeZone: query.data.timeZone ?? marketZone, locale, hasOwn },
        {
          progress: spend.data ?? [],
          fmt: (amount, currency) => formatSapilPrice(amount, currency, locale),
        },
      )
    : [];
  if (!offers.length) return null;

  const first = offers[0];
  const headline =
    first.headline || (typeof first.title === "string" ? first.title : "");
  const rule = ruleUnderName(first);
  const subline = voucherSubline(offers, shop);
  const stamp = offerStamp(offers);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        data-sapil="offers"
        className="mt-[16px] w-full flex items-center gap-[14px] text-start bg-sapil-white rounded-[20px] p-[14px] pe-[18px] border border-dashed border-sapil-accent/40 hover:border-sapil-accent [transition:border-color_.2s]"
      >
        <OfferStamp stamp={stamp} count={offers.length} />
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-[500] tracking-[.14em] uppercase text-sapil-accent">
            {t("product.offersEyebrow")} ·{" "}
            {t("product.offersCount", { count: offers.length })}
          </span>
          {/* Whole names: wrapped to two lines at most and isolated (QA-78, QA-92, QA-97). */}
          <span className="block font-[500] text-[15px] leading-[1.25] mt-[2px] line-clamp-2 [overflow-wrap:anywhere]">
            <bdi>{headline}</bdi>
          </span>
          {rule ? (
            <span className="block text-[13px] text-sapil-ink-2 [overflow-wrap:anywhere]">
              <bdi>{rule}</bdi>
            </span>
          ) : null}
          {subline ? (
            <OtherOffersLine
              subline={subline}
              className="block text-[13px] text-sapil-ink-2 line-clamp-2"
            />
          ) : null}
        </span>
        <span className="shrink-0 text-[13px] font-[500] text-sapil-accent whitespace-nowrap">
          {t("product.offersSeeAll")}
        </span>
      </button>
      {open ? (
        <OffersDialog
          offers={offers}
          product={product}
          stamp={stamp}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

/** Products whose sheet has played its entrance this visit: reopening it does not replay it. */
const revealedFor = new Set<string>();

function OffersDialog({
  offers,
  product,
  stamp,
  onClose,
}: {
  offers: PdpOffer[];
  product: CatalogProduct;
  stamp: ReturnType<typeof offerStamp>;
  onClose: () => void;
}) {
  const t = useSapilCopy();
  const [toast, setToast] = useState("");
  // The rows rise in only the first time this product's sheet opens in a visit (tester 2026-12-13).
  const [reveal] = useState(() => !revealedFor.has(product.id));
  useEffect(() => {
    revealedFor.add(product.id);
  }, [product.id]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 2200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setToast(t("product.offersCodeCopied", { code }));
    } catch {
      setToast(t("product.offersCopyFailed"));
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      label={t("product.offersTitle")}
      closeLabel={t("product.close")}
    >
      {/* The bag drawer's pastel band, with the stamp the shopper just tapped (owner 2026-12-13: it
          looked lifeless). */}
      <div className="flex items-center gap-[16px] px-[28px] pt-[28px] pb-[22px] pe-[72px] max-600:px-[22px] max-600:pt-[24px] max-600:pe-[68px] bg-[linear-gradient(120deg,var(--sapil-p-pink),var(--sapil-p-peach)_55%,var(--sapil-p-butter))] rtl:bg-[linear-gradient(240deg,var(--sapil-p-pink),var(--sapil-p-peach)_55%,var(--sapil-p-butter))]">
        <OfferStamp stamp={stamp} count={offers.length} />
        <div className="min-w-0">
          <p className="text-[12px] font-[500] tracking-[.14em] uppercase text-sapil-accent">
            {t("product.offersEyebrow")}
          </p>
          <p
            role="heading"
            aria-level={2}
            className="sapil-h text-[18px] max-749:text-[16px] font-[500] !leading-[1.15] !tracking-[.02em] mt-[4px]"
          >
            {t("product.offersTitle")}
          </p>
          <p className="text-[14px] text-sapil-ink-2 mt-[4px] line-clamp-1 [overflow-wrap:anywhere]">
            {t("product.offersOn", { name: product.title })}
          </p>
        </div>
      </div>
      <div className="px-[28px] pt-[18px] pb-[28px] max-600:px-[18px] max-600:pb-[22px]">
        <ul className="list-none p-0 mt-[20px] grid gap-[10px]">
          {offers.map((offer, index) => (
            <OfferRow
              key={offer.id}
              offer={offer}
              index={index}
              reveal={reveal}
              onCopy={(code) => void copyCode(code)}
            />
          ))}
        </ul>
        <p
          role="status"
          className="text-[14px] text-sapil-ink-2 mt-[14px] empty:hidden"
        >
          {toast}
        </p>
      </div>
    </Dialog>
  );
}

function OfferRow({
  offer,
  index,
  reveal,
  onCopy,
}: {
  offer: PdpOffer;
  index: number;
  reveal: boolean;
  onCopy: (code: string) => void;
}) {
  const { title, text, progress } = offer;
  const percent = progress
    ? Math.round((progress.value / progress.max) * 100)
    : 0;
  const action =
    "mt-[10px] inline-flex items-center min-h-[38px] px-[16px] rounded-full border border-sapil-accent/40 text-sapil-accent text-[13px] font-[500] hover:bg-sapil-accent hover:text-sapil-white [transition:background_.2s,color_.2s]";
  return (
    <li
      // The rows rise in one after another (the site's offer-row keyframes; off under reduced motion).
      className={cx(
        "flex gap-[14px] bg-sapil-white border border-sapil-line rounded-[18px] p-[16px]",
        reveal && index < REVEAL_ROWS && "offer-row",
        offer.featured && "border-sapil-accent/40 ring-1 ring-sapil-accent/20",
      )}
      style={
        reveal && index < REVEAL_ROWS
          ? { animationDelay: `${index * 40}ms` }
          : undefined
      }
    >
      <span
        aria-hidden="true"
        className={cx(
          "shrink-0 grid place-items-center w-[40px] h-[40px] rounded-full text-sapil-accent",
          CHIP[offer.icon] ?? "bg-sapil-p-peach",
        )}
      >
        <OfferGlyph icon={offer.icon} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-[500] tracking-[.12em] uppercase text-sapil-accent">
          {offer.tag}
        </p>
        <p className="font-[500] text-[15px] leading-[1.3] mt-[2px]">{title}</p>
        {text ? (
          <p className="text-[14px] leading-[1.5] text-sapil-ink-2 mt-[4px]">
            {text}
          </p>
        ) : null}
        {offer.ends ? (
          <p className="text-[13px] font-[500] text-sapil-accent mt-[4px]">
            {offer.ends}
          </p>
        ) : null}
        {progress ? (
          <div className="mt-[10px]">
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={progress.max}
              aria-valuenow={Math.round(progress.value)}
              aria-label={progress.label}
              className="h-[6px] rounded-full bg-sapil-line overflow-hidden"
            >
              <div
                className="h-full bg-sapil-accent"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="text-[13px] text-sapil-ink-2 mt-[4px]">
              {progress.label}
            </p>
          </div>
        ) : null}
        {offer.action && "href" in offer.action ? (
          <SapilLocaleLink href={offer.action.href} className={action}>
            {offer.action.label}
          </SapilLocaleLink>
        ) : null}
        {offer.action && "copy" in offer.action ? (
          <button
            type="button"
            className={action}
            onClick={() =>
              onCopy(
                offer.action && "copy" in offer.action ? offer.action.copy : "",
              )
            }
          >
            {offer.action.label}
          </button>
        ) : null}
      </div>
    </li>
  );
}

/** Rows that rise in (the rest are simply there): at most 6, 200 ms of delay in all. */
const REVEAL_ROWS = 6;

/** Each offer kind's chip, from Sapil's pastels (owner 2026-12-13). */
const CHIP: Partial<Record<OfferIcon, string>> = {
  gift: "bg-sapil-p-pink",
  bundle: "bg-sapil-p-lilac",
  tag: "bg-sapil-p-peach",
  clock: "bg-sapil-p-butter",
  star: "bg-sapil-p-butter",
  delivery: "bg-sapil-p-mint",
  card: "bg-sapil-p-sky",
  bank: "bg-sapil-p-sky",
  tiers: "bg-sapil-p-lime",
  code: "bg-sapil-p-sage",
};

/** The blue stamp: "up to 15% off", or the number of offers. On the entry card and in the sheet's band. */
function OfferStamp({
  stamp,
  count,
}: {
  stamp: ReturnType<typeof offerStamp>;
  count: number;
}) {
  const t = useSapilCopy();
  const shop = useShopCopy();
  return (
    <span className="shrink-0 w-[64px] h-[64px] rounded-[16px] bg-sapil-accent text-sapil-white grid place-items-center text-center leading-[1]">
      <span>
        {stamp?.upTo ? (
          <small className="block text-[9px] font-[500] tracking-[.12em] uppercase mb-[2px]">
            {shop("promo.upTo")}
          </small>
        ) : null}
        <b className="block font-sapil-display font-[500] text-[18px]">
          {stamp ? `${stamp.percent}%` : count}
        </b>
        <small className="block text-[10px] font-[500] tracking-[.12em] uppercase mt-[3px]">
          {stamp
            ? t("product.offersOff")
            : t("product.offersWord", { count: count })}
        </small>
      </span>
    </span>
  );
}
