"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { formatMoney } from "@/lib/format/money";
import type { Markdown } from "../utils/priceSummary";
import type { DisplayPrice } from "../utils/displayPrice";

/**
 * A product's markdown next to its price (UAE-G450): the was-price struck out and the whole
 * percentage off, both as the server sent them (`priceSummary.markdown`). Nothing is drawn when
 * the server sent no markdown; the website never compares prices or works out a percentage.
 */
export function MarkdownPrice({
  markdown,
  currency,
  className,
  showPercent = true,
}: {
  markdown: Markdown | null | undefined;
  currency: string | null | undefined;
  className?: string;
  /** False where the card shows the percentage on its photo (`CardCorner`). */
  showPercent?: boolean;
}) {
  const t = useShopCopy();
  if (!markdown || !currency) return null;
  // On a narrow card the two parts wrap as whole units (UAE-G835): the struck price never breaks
  // between its currency and amount (an identifier-like token, kept left to right in <bdi>), and
  // the badge stays on one line.
  return (
    <span className={`inline-flex max-w-full flex-wrap items-baseline gap-x-[6px] gap-y-0.5 ${className ?? ""}`} data-markdown>
      <s className="relative font-medium whitespace-nowrap text-[rgb(33_33_33/0.45)]">
        <span className="sr-only">{t("catalog.markdown.wasPrice")} </span>
        <bdi dir="ltr">{formatMoney(markdown.compareAtPrice, currency)}</bdi>
      </s>
      {showPercent && markdown.percentOff > 0 ? (
        <span className="font-semibold whitespace-nowrap text-[var(--copper,#8c4435)]">
          {t("promo.percentOff", { percent: markdown.percentOff })}
        </span>
      ) : null}
    </span>
  );
}

/**
 * Contract C5 (gap 37): the price after an automatic product discount with no condition, as the
 * server sent it (`promoPrice`), when it is below the price shown. Null otherwise.
 */
export function promoPriceBelow(price: number | null | undefined, promoPrice: number | null | undefined): number | null {
  if (price == null || promoPrice == null) return null;
  return Number.isFinite(promoPrice) && promoPrice > 0 && promoPrice < price ? promoPrice : null;
}

/**
 * The offer price, then the price before it struck out (the compare-at price when the product
 * is also marked down). No percentage: the server sends none for this price.
 *
 * Like `MarkdownPrice`, the two prices wrap as whole units on a narrow card: the was-price drops
 * to its own line instead of running under a button next to it, and neither price breaks between
 * its sign and amount (each in a nowrap `<bdi>`). `className` styles the whole price; the space
 * between the two is the gap, so a caller adds no margin (it would indent a wrapped line). The
 * hidden "was" label stays inside the `relative` `<s>` (QA-113: it never escapes a scroller).
 */
export function PromoPrice({
  price,
  promoPrice,
  markdown,
  currency,
  className,
}: {
  price: number;
  promoPrice: number;
  markdown: Markdown | null | undefined;
  currency: string | null | undefined;
  className?: string;
}) {
  const t = useShopCopy();
  return (
    <span
      className={`inline-flex max-w-full flex-wrap items-baseline gap-x-[6px] gap-y-0.5 ${className ?? ""}`}
      data-promo-price-pair
    >
      <span data-promo-price className="whitespace-nowrap">
        <bdi dir="ltr">{formatMoney(promoPrice, currency)}</bdi>
      </span>
      <s className="relative font-medium whitespace-nowrap text-[rgb(33_33_33/0.45)]">
        <span className="sr-only">{t("catalog.markdown.wasPrice")} </span>
        <bdi dir="ltr">{formatMoney(markdown?.compareAtPrice ?? price, currency)}</bdi>
      </s>
    </span>
  );
}

/**
 * A price slot while this shopper's price is not known yet (`DisplayPrice.pending`), on both brands:
 * the same size as the price it will be (the amount drawn invisible, so nothing moves when it
 * arrives), a quiet shimmer over it, and "Getting your price…" for screen readers. Never an amount:
 * the list price is not the price when the bag will charge less (2026-12-19).
 */
export function PendingPrice({
  price,
  className,
  text,
}: {
  price?: DisplayPrice | null;
  className?: string;
  /** The amount as the brand writes it (Sapil drops ".00"), to size the slot. */
  text?: string;
}) {
  const t = useShopCopy();
  return (
    <span className={`relative inline-block align-baseline ${className ?? ""}`} aria-busy="true" data-display-price="pending">
      <bdi dir="ltr" className="invisible whitespace-nowrap" aria-hidden="true">
        {text ?? (price ? formatMoney(price.now, price.currency) : "")}
      </bdi>
      <span className="absolute inset-x-0 inset-y-[0.15em] loading-shape rounded-[2px] [--loading-shape:color-mix(in_oklab,currentColor_12%,transparent)] [--loading-shine:color-mix(in_oklab,currentColor_4%,transparent)]" aria-hidden="true" />
      <span className="sr-only">{t("price.pending")}</span>
    </span>
  );
}

/**
 * A display price (`productDisplayPrice`, the one shopper-price rule) in Swiss Arabian's style: the
 * price now, then what it was struck (with the markdown percentage when it is a markdown). Every SA
 * price of a product renders through this, via `ShopperPrice` (D56 root fix).
 */
export function DisplayPriceText({
  price,
  className,
  nowClassName,
  showPercent,
}: {
  price: DisplayPrice;
  /**
   * On the was-part's wrapper, as `PromoPrice` / `MarkdownPrice` take it. No margin: the space
   * before the was-part is an ordinary space, so a was-price on its own line is not indented.
   */
  className?: string;
  /** On the price now, when it stands alone (no automatic discount). */
  nowClassName?: string;
  showPercent?: boolean;
}) {
  if (price.pending) return <PendingPrice price={price} className={nowClassName} />;
  if (price.source === "promo" && price.was != null) {
    return <PromoPrice price={price.was} promoPrice={price.now} markdown={null} currency={price.currency} className={className} />;
  }
  return (
    <>
      <bdi dir="ltr" className={nowClassName ?? "whitespace-nowrap"} data-display-price={price.source}>
        {formatMoney(price.now, price.currency)}
      </bdi>
      {price.source === "markdown" && price.was != null ? (
        <>
          {" "}
          <MarkdownPrice
            markdown={{ compareAtPrice: price.was, percentOff: price.percentOff ?? 0 }}
            currency={price.currency}
            className={className}
            showPercent={showPercent}
          />
        </>
      ) : null}
    </>
  );
}
