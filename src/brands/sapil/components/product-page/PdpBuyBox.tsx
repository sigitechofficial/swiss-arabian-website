"use client";

import { PendingPrice } from "@/features/catalog/components/MarkdownPrice";
import { useState, type Ref } from "react";
import type { ReturnPromise } from "@/features/afterSales/utils/returnPromise";
import type { CatalogProduct } from "@/features/catalog/constants/catalogProducts";
import type { DisplayPrice } from "@/features/catalog/utils/displayPrice";
import { useProductPurchase } from "@/features/catalog/hooks/useProductPurchase";
import type { ProductCollectionRef } from "@/features/catalog/types/product";
import type { StorefrontPdpMetafields } from "@/features/catalog/types/pdpMetafields";
import type { StorefrontMetafield } from "@/features/catalog/types/storefrontMetafields";
import { MoreDetailsRows } from "@/features/catalog/components/moreDetails/ProductMoreDetails";
import type { StorefrontReviewSummary } from "@/features/catalog/types/pdpReviews";
import type { StorefrontShippingPromise } from "@/features/catalog/types/pdpShipping";
import type { MarketDelivery } from "@/features/markets/utils/marketMerchSettings";
import { useResetOnChange } from "@/hooks/useResetOnChange";
import type { CartLine } from "@/stores/useCartStore";
import { useReviewsCopy } from "@/features/catalog/i18n/reviewsCopy";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { QuantityStepper, Stars } from "../../ui";
import { buttonClass } from "../../ui/Button";
import { cx } from "../../ui/shared";
import { useCardFactWords } from "../product/SapilProductCard";
import { SapilWishlistButton } from "../product/SapilWishlistButton";
import { deliveryPerks } from "./deliveryPerks";
import { BagIcon, DeliveryPerksList } from "./DeliveryPerksList";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { leavesOnText } from "@/lib/format/closedDays";
import { cutoffParts, useMinutesToCutoff } from "@/features/catalog/hooks/useOrderCutoff";
import { SAPIL_MORE_DETAILS_CLASSES, useSapilMoreDetailsWords } from "./moreDetails";
import { noteRows } from "./notes";
import { PdpDescription } from "./PdpDescription";
import { PdpInstalments } from "./PdpInstalments";
import { PdpOffers } from "./PdpOffers";
import { PdpShare } from "./PdpShare";
import { SapilStockAlert } from "./SapilStockAlert";
import { canBuyNow } from "@/features/catalog/utils/productPrice";

/**
 * v9 `.p-info`: name and its facts line, rating, price, pay in 4, quantity + Add to bag, offers, the
 * description (folded), notes pyramid, details and delivery notes. Buying runs on
 * the shared `useProductPurchase` (the bag line is edited once it's in the bag).
 */
export function PdpBuyBox({
  product,
  description,
  metafields,
  collection: _collection,
  reviewSummary,
  showReviewRating,
  shippingPromise,
  marketDelivery,
  cartLine,
  money,
  displayPrice,
  returnPromise = null,
  addRowRef,
  concentration,
  share = null,
  moreDetails = [],
}: {
  product: CatalogProduct;
  /** "edp" / "extrait" as the API sends it (none: no kind shown) */
  concentration?: string | null;
  description: string | null;
  metafields: StorefrontPdpMetafields | null | undefined;
  collection: ProductCollectionRef | null | undefined;
  reviewSummary: StorefrontReviewSummary | null | undefined;
  showReviewRating: boolean;
  shippingPromise: StorefrontShippingPromise | null;
  marketDelivery: MarketDelivery | null;
  cartLine: CartLine | undefined;
  money: (n: number) => string;
  /** This shopper's price (`useProductDisplayPrice`, the one rule, D56); null: unavailable. */
  displayPrice: DisplayPrice | null;
  /** The market's return promise (`returnPromise`, D133); null: none shown. */
  returnPromise?: ReturnPromise | null;
  /** the Add to bag row (the sticky bar shows once it scrolls away) */
  addRowRef?: Ref<HTMLDivElement>;
  /** Canonical product address and share image; no share row without it. */
  share?: { url: string; image?: string | null } | null;
  /** Website-visible fields without a layout of their own: more rows of the details card. */
  moreDetails?: readonly StorefrontMetafield[];
}) {
  const t = useSapilCopy();
  // Wording both brands share (closed days).
  const shared = useShopCopy();
  const locale = useShopLocale();
  const moreDetailsWords = useSapilMoreDetailsWords();
  const reviewsCopy = useReviewsCopy();
  const purchase = useProductPurchase(product, cartLine);
  const [status, setStatus] = useState("");
  useResetOnChange(product.slug, () => setStatus(""));

  const rows = noteRows(metafields);
  const family = metafields?.fragrance_family_text?.trim();
  const size = metafields?.size?.trim();
  // Under the name, as the cards say it (owner 2026-12-30): "EDP · MEN · 100ML · WOODY". The card's own
  // words when the API sends them (format line and who it is for); else the type and size of the page.
  const cardWords = useCardFactWords(product);
  const facts = [
    ...(cardWords.length
      ? cardWords
      : [concentration === "edp" ? t("product.kindEdp") : concentration === "extrait" ? t("product.kindExtrait") : null, size ?? null]),
    family ?? null,
  ].filter((word): word is string => Boolean(word));
  // A product that can't be bought now promises no delivery time (UAE-G846).
  const buyable = canBuyNow(product);
  const perks = deliveryPerks(shippingPromise, marketDelivery, returnPromise).filter((perk) => buyable || perk.kind !== "days");
  // Same-day dispatch cut-off of the market's delivery, counted live (UAE-G105).
  const cutoffMinutes = useMinutesToCutoff(buyable ? shippingPromise?.orderCutoff : null);
  // While closed days hold orders back (ST-16).
  const leavesLine = buyable ? leavesOnText(shippingPromise?.leavesOn, shared, locale) : null;
  const cutoff = cutoffMinutes == null ? null : cutoffParts(cutoffMinutes);
  const layerLabel = { top: t("product.top"), heart: t("product.heart"), base: t("product.base") };

  const add = () => {
    const result = purchase.add();
    // In the bag already: the button opened the bag, nothing to say.
    if (result.status === "opened") return;
    setStatus(
      result.status === "full"
        ? t(result.limitedBy === "LINE_LIMIT" ? "product.lineLimit" : "product.fullLine", { count: result.maxQuantity })
        : result.quantity > 1
          ? t("product.addedManyToBag", { count: result.quantity, name: product.title })
          : t("product.addedToBag", { name: product.title }),
    );
  };

  return (
    <div>
      <h1
        id="product-name"
        className="font-sapil-sans font-[500] text-[24px] !leading-[1.15] mb-[6px] max-749:text-[22px]"
      >
        {product.title}
      </h1>
      {facts.length ? (
        <p className="m-0 mb-[12px] text-[13px] text-sapil-muted uppercase tracking-[.06em]">{facts.join(" · ")}</p>
      ) : (
        <div className="mb-[6px]" />
      )}
      {showReviewRating && reviewSummary ? (
        <div className="flex items-center gap-[10px] text-[14px]">
          <Stars rating={reviewSummary.averageRating} label={reviewsCopy.rated(reviewSummary.averageRating)} size={18} />
          <b>{reviewSummary.averageRating.toFixed(1)}</b>
          <a href="#reviews" className="underline underline-offset-[3px]">
            {t("product.reviewsCount", { count: reviewSummary.reviewCount })}
          </a>
        </div>
      ) : null}
      <div className="flex items-center flex-wrap gap-[14px] mt-[16px] mb-[14px]">
        {/* This shopper's price: list, markdown and automatic discount by the one rule (D56). */}
        <span className="text-[22px] font-[500] tabular-nums max-749:text-[20px]" data-display-price={displayPrice?.pending ? undefined : displayPrice?.source}>
          {displayPrice?.pending ? (
            <PendingPrice text={money(displayPrice.now)} />
          ) : displayPrice ? (
            money(displayPrice.now)
          ) : (
            t("product.unavailable")
          )}
        </span>
        {displayPrice?.was != null && !displayPrice.pending ? (
          <s className="text-[18px] text-sapil-muted font-[500]">
            <span className="sr-only">{t("product.was")} </span>
            {money(displayPrice.was)}
          </s>
        ) : null}
      </div>
      {product.fewLeft && product.price != null && product.isSellable !== false ? (
        // The market's real stock at or under its own number (UAE-G103): a fact, never a timer.
        <p data-few-left className="m-0 mb-[12px] text-[14px] font-[500] text-sapil-sale">
          {t("product.fewLeft", { count: product.fewLeft })}
        </p>
      ) : null}
      {/* Tabby (instalments) right above the quantity and Add to bag (owner 2026-12-18; it sat under
          them). Instalments split what the bag will charge, not the list price. */}
      {displayPrice && !displayPrice.pending && displayPrice.now > 0 && !purchase.needsAlert ? (
        <PdpInstalments price={displayPrice.now} currency={displayPrice.currency} money={money} />
      ) : null}

      {/* No "Quantity to add" label and no in-bag note above the buttons (owner 2026-12-30): the stepper
          and Add to bag say it; the bag's own count is in the header. */}
      {/* The button keeps its label on one line: below ~200px of room it moves to its own row (SE-7). */}
      <div ref={addRowRef} data-sapil="buy-row" className="flex flex-wrap gap-[12px] items-center">
        {purchase.needsAlert && purchase.unavailable ? (
          <button type="button" disabled className={cx(buttonClass("dark"), "flex-[1_1_200px] whitespace-nowrap !h-[48px] !text-[15px] !rounded-[16px] max-900:!text-[14px]")}>
            {t("product.unavailable")}
          </button>
        ) : purchase.needsAlert ? (
          // Out of stock: say so, and offer an email when it's back (as on Swiss Arabian).
          <>
            <p className="basis-full text-[14px] font-[500] text-sapil-sale m-0">{t("product.outOfStock")}</p>
            <SapilStockAlert
              product={product}
              className={cx(buttonClass("dark"), "flex-[1_1_200px] whitespace-nowrap !h-[48px] !text-[15px] !rounded-[16px] max-900:!text-[14px]")}
            />
          </>
        ) : (
          <>
            <QuantityStepper
              variant="big"
              value={purchase.displayQty}
              onChange={purchase.setDisplayQuantity}
              max={purchase.canIncrease ? (purchase.maxQuantity ?? undefined) : purchase.displayQty}
              labels={{
                group: t("bag.quantity", { name: product.title }),
                decrease: t("bag.decrease", { name: product.title }),
                increase: t("bag.increase", { name: product.title }),
              }}
            />
            <button
              type="button"
              onClick={add}
              // The bag already holds the most one order can have: off, and says so (owner, 2026-12-21). In the
              // bag the stepper is the line and the button opens the bag (owner 2027-01-01), never off.
              disabled={!purchase.editsLine && purchase.room.full}
              className={cx(
                buttonClass("bag"),
                "flex-[1_1_200px] !h-[48px] !text-[15px] !rounded-[16px] gap-[10px] [&_svg]:w-[20px] [&_svg]:h-[20px] [&_svg]:shrink-0 max-900:!text-[14px] disabled:cursor-not-allowed disabled:opacity-55",
              )}
            >
              <BagIcon />
              <span className="whitespace-nowrap">
                {purchase.editsLine
                  ? t("product.viewBag")
                  : purchase.room.full && purchase.room.limit != null
                  ? purchase.room.limitedBy === "LINE_LIMIT"
                    ? t("product.lineLimitInBag", { count: purchase.room.limit })
                    : t("bag.stockLimit", { count: purchase.room.limit })
                  : t("product.addToBag")}
              </span>
            </button>
          </>
        )}
        {/* Saving matters most when the product can't be bought right now. */}
        <SapilWishlistButton productId={product.id} name={product.title} variant="page" />
      </div>
      {/* Said to screen readers only (owner 2027-01-01: no "3 × … added to your bag" line on the page; the bag
          opens and the header's count changes). */}
      <p role="status" className="sr-only">
        {status}
      </p>
      {/* "Offers for you" right under Add to bag (owner 2026-12-18; it sat under the price). */}
      <PdpOffers product={product} quantity={purchase.displayQty} />
      {/* The description after Add to bag, folded to three lines (owner 2027-01-01): long ones pushed the
          button off the first screen. */}
      {description ? <PdpDescription text={description} /> : null}

      {rows.length ? (
        <>
          <h2 className="font-sapil-sans font-[500] text-[15px] leading-normal mt-[14px] mb-[2px]">{t("product.fragranceNotes")}</h2>
          {/* Simply the notes (owner 2026-12-30): each layer's name and its notes as text, no colours, icons or
              hint lines. The rows start where the heading starts (owner 2027-01-01): no inset card. */}
          <dl data-sapil="pyramid" className="m-0">
            {rows.map((row) => (
              <div
                key={row.layer}
                className="grid grid-cols-[80px_minmax(0,1fr)] gap-[16px] py-[10px] border-b border-sapil-line last:border-b-0 text-[14px] leading-[1.5]"
              >
                <dt className="font-[500]">{layerLabel[row.layer]}</dt>
                <dd className="m-0 text-sapil-ink-2">{row.notes.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : null}

      {/* No "Collection" row (owner 2026-12-30): the breadcrumb already names it. Size and fragrance family
          are in the facts line under the name; this box keeps only the fields the admin adds. */}
      {moreDetails.length ? (
        <dl className="my-[20px] bg-sapil-white rounded-[24px] px-[20px] py-[4px] shadow-[0_1px_2px_rgba(60,45,30,.05)]">
          {/* Fields the admin adds (Settings → Metafields, website can read it), in the same rows. */}
          <MoreDetailsRows fields={moreDetails} words={moreDetailsWords} classes={SAPIL_MORE_DETAILS_CLASSES} />
        </dl>
      ) : null}

      {leavesLine ? (
        <p data-leaves-on className="m-0 mt-[16px] text-[15px] font-[500] text-sapil-ink">
          {leavesLine}
        </p>
      ) : null}
      {cutoff ? (
        <p data-order-cutoff className="m-0 mt-[16px] text-[14px] font-[500] text-sapil-ink">
          {t("product.cutoff", {
            time: !cutoff.hours
              ? t("product.cutoffMinutes", { minutes: String(cutoff.minutes) })
              : !cutoff.minutes
                ? t("product.cutoffHours", { hours: String(cutoff.hours) })
                : t("product.cutoffHoursMinutes", { hours: String(cutoff.hours), minutes: String(cutoff.minutes) }),
          })}
        </p>
      ) : null}
      {/* On the page's own white the perk cards do not show, so their inset only pushed the icons in: they
          start at the column's edge, as the headings (owner 2027-01-01). */}
      <DeliveryPerksList perks={perks} money={money} className="mt-[8px] [&>li]:px-0" />

      {share ? <PdpShare url={share.url} title={product.title} image={share.image} /> : null}
    </div>
  );
}
