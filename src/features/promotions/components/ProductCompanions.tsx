"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { itemPrice } from "../utils/itemPrice";

import { RecommendationSection } from "@/components/shared/RecommendationSection";
import type { ReactNode } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { ScentWords, shownFamilies } from "@/features/home/components/landing/CardScent";
import { bottle } from "@/styles/landingChrome";
import { cardName, cardPrice, cardScent, cardText, cardTextNoScent, photoCorner } from "@/styles/productCard";
import { pageContainer } from "@/styles/siteChrome";
import { CatalogProductCard } from "@/features/catalog/components/catalog/CatalogProductCard";
import { CardRating } from "@/features/catalog/components/CardRating";
import { PendingPrice } from "@/features/catalog/components/MarkdownPrice";
import { formatMoney } from "@/lib/format/money";
import { MoneySummary } from "./MoneySummary";
import { companionCopy } from "../types/companions";
import { railHeading } from "../hooks/useEmptyBagRecovery";
import { companionCard, companionRef, useProductCompanions } from "../hooks/useProductCompanions";
import { useCardOffers } from "../hooks/useCardOffers";
import {
  cartCta,
  cartCtaDisabled,
  cartSummary,
  cartSummaryTitle,
  cartTotals,
  cartTotalsLine,
} from "@/styles/cartChrome";
import {
  related,
  relatedAll,
  relatedGrid,
  relatedHead,
  relatedTitle,
  pdpSectionSpace,
} from "@/styles/pdpChrome";
import { busyButtonProps } from "@/components/ui/BusyContent";
import { MediaImage } from "@/components/ui/MediaImage";

/** This product and three others (owner, 2026-12-25: five were too many). */
const MAX_PIECES = 4;

/**
 * Cards side by side; on phones slim rows (photo, words, tick) one under the other, so the whole set,
 * its total and "Add selected" are in one view (owner, 2026-12-26; they scrolled sideways, out of sight).
 */
const pieceRow = "m-0 grid list-none grid-cols-4 gap-3 p-0 max-[767px]:grid-cols-1 max-[767px]:gap-2";

const pieceLabel =
  "flex flex-1 flex-col max-[767px]:grid max-[767px]:grid-cols-[3.75rem_minmax(0,1fr)_auto] max-[767px]:items-center max-[767px]:gap-x-3";

/**
 * The photo gives up its empty ground, so the heading and whole cards fit a laptop's screen under the
 * header, as the shop's cards do (`cardPhotoShape`; owner, 2026-12-28). A phone row's small photo is square.
 */
const piecePhoto = "aspect-square min-[768px]:max-h-[clamp(11rem,100svh-26.5rem,14rem)]";

/** A phone row's end, level with the price: the product's link, or "This product". */
const pieceRowEnd = "max-[767px]:absolute max-[767px]:inset-e-2 max-[767px]:bottom-0 max-[767px]:m-0 max-[767px]:py-2";

/** The total under the rows: on phones no title, and no subtotal that only repeats the total. */
const pieceTotals =
  "max-[767px]:mb-2 max-[767px]:border-b-0 max-[767px]:pb-0 max-[767px]:[&>div]:mt-0 max-[767px]:[&>div]:border-t-0 max-[767px]:[&>div]:py-1!";

function pieceCardClass(on: boolean, inStock: boolean) {
  const baseClass =
    `group relative flex min-w-0 flex-col overflow-hidden ${photoCorner} border bg-white p-2 transition-[border-color,box-shadow,background-color] duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-copper/35`;
  if (!inStock)
    return `${baseClass} cursor-not-allowed border-ink/10 opacity-50`;
  if (on) {
    return `${baseClass} border-copper bg-sand shadow-[0_0_0_1px_var(--color-copper),0_16px_36px_rgba(140,68,53,0.16)] max-[767px]:shadow-[0_0_0_1px_var(--color-copper)]`;
  }
  return `${baseClass} border-ink/10 shadow-[0_8px_22px_rgba(60,40,25,0.05)] hover:border-copper/45 hover:shadow-[0_14px_30px_rgba(140,68,53,0.12)] max-[767px]:shadow-none`;
}

/** The card's tick: filled when the card is selected (drawn from the state, not a sibling input). */
function SelectMark({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-7 shrink-0 place-items-center rounded-full border shadow-[0_1px_2px_rgba(36,31,27,0.06)] transition-colors ${on ? "border-copper bg-copper text-white" : "border-ink/18 bg-white text-transparent"}`}
    >
      <svg
        viewBox="0 0 16 16"
        className="size-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
      >
        <path
          d="M3.2 8.2 6.4 11.2 12.8 4.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function ProductCompanions({
  productId,
  marketCode,
  fallback,
  omitGroupIds = [],
  omitCollectionSlugs = [],
}: {
  productId: string;
  marketCode?: string | null;
  fallback: ReactNode;
  /** Merch already renders these groups, so the companion copy is left out. */
  omitGroupIds?: string[];
  /** See useProductCompanions. */
  omitCollectionSlugs?: string[];
}) {
  const t = useShopCopy();
  // Data, selection, price preview and "add selected": shared with every brand.
  const {
    pending,
    empty,
    data,
    currency,
    bundle,
    later,
    pieces,
    selected,
    toggle,
    summary: { working, message, subtotal, total, discount },
    ready,
    addSelected,
  } = useProductCompanions({ productId, marketCode, omitGroupIds, omitCollectionSlugs, maxPieces: MAX_PIECES });
  const copy = companionCopy(data?.copy ?? {}, t);
  // Gap 37: related rows show the same offer line and promo price as the collection grid.
  const cardOffer = useCardOffers((later ?? []).flatMap((group) => group.products.map((product) => product.productId)));
  const namesScents = pieces.some((piece) => shownFamilies(piece.fragranceFamilyCodes).length > 0);
  if (pending) return null;
  if (empty || !data) return <>{fallback}</>;

  return (
    <>
      {bundle && pieces.length > 0 ? (
        <RecommendationSection
          surface="pdp_bought_together"
          products={pieces.filter((p) => p.sku !== data.current?.sku).map(companionRef)}
          className={`bg-warm ${pdpSectionSpace}`}
          aria-labelledby="companion-heading"
        >
          <div className={pageContainer}>
            <div className={relatedHead}>
              <h2 className={relatedTitle} id="companion-heading">{railHeading(bundle.heading)}</h2>
            </div>
            <div className="grid items-start gap-5 max-[1199px]:grid-cols-1 min-[1200px]:grid-cols-[minmax(0,1fr)_300px] max-[767px]:gap-2">
              <ul className={pieceRow}>
                {pieces.map((product) => {
                  const current = product.sku === data.current?.sku;
                  const on = selected.includes(product.sku);
                  // The card's own words: "Add" / "Added" ("This product" for the one on the page).
                  const label = current
                    ? copy.thisProduct
                    : on
                      ? t("promotions.companions.added")
                      : t("promotions.companions.add");
                  return (
                    <li
                      key={product.sku}
                      className={pieceCardClass(on, product.inStock)}
                    >
                      {/* The whole card selects (owner, Azure dev 2026-12-18: "tapping card shall
                          allow select"); the product page is the link under the price. */}
                      <label
                        className={`${pieceLabel} ${product.inStock ? "cursor-pointer" : "cursor-not-allowed"}`}
                      >
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={on}
                          disabled={!product.inStock}
                          aria-label={product.title}
                          onChange={() => toggle(product.sku)}
                        />
                        <span className="flex items-center justify-between gap-1 px-1.5 py-1 max-[767px]:order-last max-[767px]:self-start max-[767px]:p-0">
                          <span
                            className={`text-caption font-semibold whitespace-nowrap capitalize transition-colors max-[767px]:hidden ${on ? "text-copper" : "text-sa-secondary"}`}
                          >
                            {label}
                          </span>
                          <SelectMark on={on} />
                        </span>
                        <span className={`isolate mx-1 block overflow-hidden ${piecePhoto} ${photoCorner} max-[767px]:mx-0 bg-white bg-[image:var(--tile-product,none)]`}>
                          {product.image ? (
                            <MediaImage
                              src={product.image}
                              alt=""
                              width={240}
                              height={240}
                              className="size-full object-contain p-1 mix-blend-multiply"
                            />
                          ) : (
                            <span className={`${bottle} block size-full`} aria-hidden="true" />
                          )}
                        </span>
                        {/* The label fills the card, so the links under it are level: no room is kept
                            for a second name line that no card in the row has. */}
                        <span className={`mx-2 mt-2.5 flex flex-col [--name-lines:1] max-[767px]:m-0 max-[767px]:min-h-0! ${namesScents ? cardText : cardTextNoScent}`}>
                          {shownFamilies(product.fragranceFamilyCodes).length ? (
                            <span className={cardScent}>
                              <ScentWords codes={product.fragranceFamilyCodes} />
                            </span>
                          ) : namesScents ? (
                            // Beside cards that name a scent the line stays, empty: the names start level.
                            <span className={`${cardScent} max-[767px]:hidden`} aria-hidden="true">{"\u00a0"}</span>
                          ) : null}
                          <span className={cardName}>
                            {titleWords(product.title)}
                          </span>
                          <CardRating rating={product.rating} />
                          {itemPrice(product, currency) ? (
                            <span className={cardPrice}>
                              {itemPrice(product, currency)}
                            </span>
                          ) : null}
                        </span>
                      </label>
                      {current ? (
                        <span
                          aria-hidden="true"
                          className={`${pieceRowEnd} pointer-events-none text-caption font-semibold text-copper capitalize min-[768px]:hidden`}
                        >
                          {label}
                        </span>
                      ) : null}
                      {product.slug ? (
                        <LocaleLink
                          href={`/products/${product.slug}`}
                          className={`mx-2 mt-1.5 mb-1 w-fit text-caption text-sa-secondary underline underline-offset-[3px] hover:text-copper ${pieceRowEnd} ${current ? "max-[767px]:hidden" : ""}`}
                        >
                          {t("promotions.companions.view")}
                        </LocaleLink>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              <aside className={cartSummary}>
                <p className={`${cartSummaryTitle} max-[767px]:hidden`}>{t("promotions.companions.summary")}</p>
                {subtotal != null && total != null && discount != null ? (
                  <MoneySummary
                    className={`${cartTotals} ${pieceTotals} ${discount ? "" : "max-[767px]:[&>div:first-child]:hidden"}`}
                    currency={currency}
                    subtotal={subtotal}
                    discount={discount}
                    shippingDiscount={0}
                    total={total}
                    busy={working}
                  />
                ) : working ? (
                  // Before the server's first total: the same rows, no amount (D56).
                  <dl className={`${cartTotals} ${pieceTotals} max-[767px]:[&>div:first-child]:hidden`}>
                    <div>
                      <dt>{t("orders.subtotal")}</dt>
                      <dd><PendingPrice text={formatMoney(0, currency)} /></dd>
                    </div>
                    <div className={cartTotalsLine}>
                      <dt>{t("orders.total")}</dt>
                      <dd><PendingPrice text={formatMoney(0, currency)} /></dd>
                    </div>
                  </dl>
                ) : null}
                {message ? (
                  <p className="mb-3 text-label max-[767px]:mt-0 max-[767px]:mb-1 max-[767px]:text-caption">{message}</p>
                ) : null}
                <button
                  // While only the price is worked out it waits without fading: the figures shimmer.
                  className={ready || working ? cartCta : `${cartCta} ${cartCtaDisabled}`}
                  type="button"
                  disabled={!ready}
                  {...busyButtonProps(working)}
                  onClick={addSelected}
                >
                  {copy.addSelected}
                </button>
              </aside>
            </div>
          </div>
        </RecommendationSection>
      ) : null}
      {later.map((group) => (
        <RecommendationSection
          surface="pdp_companions"
          products={group.products.map(companionRef)}
          className={related}
          key={group.id}
        >
          <div className={pageContainer}>
            <div className={relatedHead}>
              <p className={relatedTitle}>{railHeading(group.heading)}</p>
              {group.seeAllPath ? (
                <LocaleLink className={relatedAll} href={group.seeAllPath}>
                  {copy.seeAll}
                </LocaleLink>
              ) : null}
            </div>
            <ul className={relatedGrid} role="list">
              {group.products.map((product) => {
                const card = companionCard(product, currency);
                if (!card) return null;
                return (
                  <CatalogProductCard
                    key={product.sku}
                    product={card}
                    hideAdd={!product.inStock}
                    {...cardOffer(product.productId)}
                  />
                );
              })}
            </ul>
          </div>
        </RecommendationSection>
      ))}
    </>
  );
}
