"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { itemPrice } from "../utils/itemPrice";

import { RecommendationSection } from "@/components/shared/RecommendationSection";
import type { ReactNode } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { bottle } from "@/styles/landingChrome";
import { pageContainer } from "@/styles/siteChrome";
import { CatalogProductCard } from "@/features/catalog/components/catalog/CatalogProductCard";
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
} from "@/styles/cartChrome";
import {
  related,
  relatedAll,
  relatedGrid,
  relatedHead,
  relatedTitle,
} from "@/styles/pdpChrome";
import { MediaImage } from "@/components/ui/MediaImage";

function pieceCardClass(on: boolean, inStock: boolean) {
  const baseClass =
    "group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-white p-2 transition-[border-color,box-shadow,background-color] duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-copper/35";
  if (!inStock)
    return `${baseClass} cursor-not-allowed border-ink/10 opacity-50`;
  if (on) {
    return `${baseClass} border-copper bg-sand shadow-[0_0_0_1px_var(--color-copper),0_16px_36px_rgba(140,68,53,0.16)]`;
  }
  return `${baseClass} border-ink/10 shadow-[0_8px_22px_rgba(60,40,25,0.05)] hover:border-copper/45 hover:shadow-[0_14px_30px_rgba(140,68,53,0.12)]`;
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
    message,
    subtotal,
    total,
    discount,
    ready,
    addSelected,
  } = useProductCompanions({ productId, marketCode, omitGroupIds, omitCollectionSlugs });
  const copy = companionCopy(data?.copy ?? {}, t);
  // Gap 37: related rows show the same offer line and promo price as the collection grid.
  const cardOffer = useCardOffers((later ?? []).flatMap((group) => group.products.map((product) => product.productId)));
  if (pending) return null;
  if (empty || !data) return <>{fallback}</>;

  return (
    <>
      {bundle && pieces.length > 0 ? (
        <RecommendationSection
          surface="pdp_bought_together"
          products={pieces.filter((p) => p.sku !== data.current?.sku).map(companionRef)}
          className="bg-warm py-16"
          aria-labelledby="companion-heading"
        >
          <div className={pageContainer}>
            <div className="mb-8 flex items-end justify-between gap-6 max-[900px]:grid max-[900px]:grid-cols-1 [&_[data-heading]]:m-0 [&_[data-heading]]:text-[clamp(1.6rem,3vw,2.2rem)] [&_[data-heading]]:font-medium">
              <div>
                <p className="m-0 mb-1.5 text-caption font-bold tracking-[0.08em] text-copper uppercase">
                  {t("promotions.companions.eyebrow")}
                </p>
                <div data-heading id="companion-heading">{railHeading(bundle.heading)}</div>
              </div>
            </div>
            <div className="grid items-start gap-5 max-[900px]:grid-cols-1 min-[901px]:grid-cols-[minmax(0,1fr)_300px]">
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-4 p-0">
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
                        className={`flex flex-1 flex-col ${product.inStock ? "cursor-pointer" : "cursor-not-allowed"}`}
                      >
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={on}
                          disabled={!product.inStock}
                          aria-label={product.title}
                          onChange={() => toggle(product.sku)}
                        />
                        <span className="flex items-center justify-between gap-2 px-1.5 py-1">
                          <span
                            className={`text-caption font-bold tracking-[0.08em] uppercase transition-colors ${on ? "text-copper" : "text-sa-secondary"}`}
                          >
                            {label}
                          </span>
                          <SelectMark on={on} />
                        </span>
                        <span className="isolate mx-1 block overflow-hidden rounded-xl bg-white bg-[image:var(--tile-product,none)]">
                          {product.image ? (
                            <MediaImage
                              src={product.image}
                              alt=""
                              width={240}
                              height={240}
                              className="aspect-square w-full object-contain p-3 mix-blend-multiply"
                            />
                          ) : (
                            <span className={`${bottle} block aspect-square w-full`} aria-hidden="true" />
                          )}
                        </span>
                        <span className="flex flex-1 flex-col gap-1 px-2 pt-3">
                          <span className="font-[family-name:var(--font-display)] text-body-lg leading-snug text-ink">
                            {titleWords(product.title)}
                          </span>
                          {itemPrice(product, currency) ? (
                            <span className="text-label font-semibold text-copper">
                              {itemPrice(product, currency)}
                            </span>
                          ) : null}
                        </span>
                      </label>
                      {product.slug ? (
                        <LocaleLink
                          href={`/products/${product.slug}`}
                          className="mx-2 mt-1.5 mb-1 w-fit text-caption text-sa-secondary underline underline-offset-[3px] hover:text-copper"
                        >
                          {t("promotions.companions.view")}
                        </LocaleLink>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              <aside className={cartSummary}>
                <p className={cartSummaryTitle}>{t("promotions.companions.summary")}</p>
                {subtotal != null && total != null && discount != null ? (
                  <MoneySummary
                    className={cartTotals}
                    currency={currency}
                    subtotal={subtotal}
                    discount={discount}
                    shippingDiscount={0}
                    total={total}
                  />
                ) : null}
                {message ? (
                  <p className="mb-3 text-label">{message}</p>
                ) : null}
                <button
                  className={ready ? cartCta : `${cartCta} ${cartCtaDisabled}`}
                  type="button"
                  disabled={!ready}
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
                    dense={false}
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
