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
import { useUiStore } from "@/stores/useUiStore";
import { useReviewsCopy } from "@/features/catalog/i18n/reviewsCopy";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { QuantityStepper, Stars } from "../../ui";
import { buttonClass } from "../../ui/Button";
import { cx, tintStyle } from "../../ui/shared";
import { productGender } from "../product/productCardModel";
import { SapilLocaleLink } from "../product/SapilLocaleLink";
import { SapilWishlistButton } from "../product/SapilWishlistButton";
import { deliveryPerks } from "./deliveryPerks";
import { BagIcon, DeliveryPerksList } from "./DeliveryPerksList";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { leavesOnText } from "@/lib/format/closedDays";
import { cutoffParts, useMinutesToCutoff } from "@/features/catalog/hooks/useOrderCutoff";
import { SAPIL_MORE_DETAILS_CLASSES, useSapilMoreDetailsWords } from "./moreDetails";
import { noteRows, noteTone } from "./notes";
import { PdpInstalments } from "./PdpInstalments";
import { PdpOffers } from "./PdpOffers";
import { PdpShare } from "./PdpShare";
import { SapilStockAlert } from "./SapilStockAlert";
import { canBuyNow } from "@/features/catalog/utils/productPrice";

/**
 * v9 `.p-info`: kicker, name, rating, price, description, quantity + Add to
 * bag, pay in 4, notes pyramid, details and delivery notes. Buying runs on
 * the shared `useProductPurchase` (the bag line is edited once it's in the bag).
 */
export function PdpBuyBox({
  product,
  description,
  metafields,
  collection,
  reviewSummary,
  showReviewRating,
  shippingPromise,
  codAllowed,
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
  /** False: this product has no cash on delivery, so that perk is left out. */
  codAllowed?: boolean;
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
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const [status, setStatus] = useState("");
  useResetOnChange(product.slug, () => setStatus(""));

  const gender = productGender(product);
  const forWho = gender === "her" ? t("product.forHer") : gender === "him" ? t("product.forHim") : gender ? t("product.forEveryone") : null;
  // Only the API's own value (the shared CatalogProduct may hold a guess from the title).
  const kind =
    concentration === "edp"
      ? t("product.kindEdpLong")
      : concentration === "extrait"
        ? t("product.kindExtraitLong")
        : null;
  const kicker = [forWho, kind].filter(Boolean).join(" · ");
  const rows = noteRows(metafields);
  const family = metafields?.fragrance_family_text?.trim();
  const size = metafields?.size?.trim();
  // A product that can't be bought now promises no delivery time (UAE-G846).
  const buyable = canBuyNow(product);
  const perks = deliveryPerks(shippingPromise, marketDelivery, returnPromise, codAllowed).filter((perk) => buyable || perk.kind !== "days");
  // Same-day dispatch cut-off of the market's delivery, counted live (UAE-G105).
  const cutoffMinutes = useMinutesToCutoff(buyable ? shippingPromise?.orderCutoff : null);
  // While closed days hold orders back (ST-16).
  const leavesLine = buyable ? leavesOnText(shippingPromise?.leavesOn, shared, locale) : null;
  const cutoff = cutoffMinutes == null ? null : cutoffParts(cutoffMinutes);
  const layerLabel = { top: t("product.top"), heart: t("product.heart"), base: t("product.base") };
  const layerHint = { top: t("product.topHint"), heart: t("product.heartHint"), base: t("product.baseHint") };

  const add = () => {
    const result = purchase.add();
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
      {kicker ? <p className="text-[15px] text-sapil-ink-2">{kicker}</p> : null}
      <h1
        id="product-name"
        className="font-sapil-sans !font-[600] text-[32px] !leading-[1.15] !tracking-[-.01em] mt-[8px] mb-[12px] max-749:text-[26px]"
      >
        {product.title}
      </h1>
      {showReviewRating && reviewSummary ? (
        <div className="flex items-center gap-[10px] text-[15px]">
          <Stars rating={reviewSummary.averageRating} label={reviewsCopy.rated(reviewSummary.averageRating)} size={18} />
          <b>{reviewSummary.averageRating.toFixed(1)}</b>
          <a href="#reviews" className="underline underline-offset-[3px]">
            {t("product.reviewsCount", { count: reviewSummary.reviewCount })}
          </a>
        </div>
      ) : null}
      <div className="flex items-center flex-wrap gap-[14px] mt-[16px] mb-[14px]">
        {/* This shopper's price: list, markdown and automatic discount by the one rule (D56). */}
        <span className="text-[26px] font-[700] tracking-[-.02em] tabular-nums max-749:text-[22px]" data-display-price={displayPrice?.pending ? undefined : displayPrice?.source}>
          {displayPrice?.pending ? (
            <PendingPrice text={money(displayPrice.now)} />
          ) : displayPrice ? (
            money(displayPrice.now)
          ) : (
            t("product.unavailable")
          )}
        </span>
        {displayPrice?.was != null && !displayPrice.pending ? (
          <s className="text-[20px] text-sapil-muted font-[500]">
            <span className="sr-only">{t("product.was")} </span>
            {money(displayPrice.was)}
          </s>
        ) : null}
      </div>
      {product.fewLeft && product.price != null && product.isSellable !== false ? (
        // The market's real stock at or under its own number (UAE-G103): a fact, never a timer.
        <p data-few-left className="m-0 mb-[12px] text-[15px] font-[600] text-sapil-sale">
          {t("product.fewLeft", { count: product.fewLeft })}
        </p>
      ) : null}
      {description ? <p className="text-[17px] leading-[1.6] text-sapil-ink-2 max-w-[56ch] whitespace-pre-line">{description}</p> : null}
      {/* Tabby (instalments) right above the quantity and Add to bag (owner 2026-12-18; it sat under
          them). Instalments split what the bag will charge, not the list price. */}
      {displayPrice && !displayPrice.pending && displayPrice.now > 0 && !purchase.needsAlert ? (
        <PdpInstalments price={displayPrice.now} currency={displayPrice.currency} money={money} />
      ) : null}

      {!purchase.needsAlert ? (
        // The picker is how many Add to bag adds (owner, 2026-12-11), so it says so; the bag's own
        // count sits beside it with a way to the bag (2.6, 2026-12-18).
        <div
          className={cx(
            "flex flex-wrap items-baseline justify-between gap-x-[16px] gap-y-[4px] text-[14px] text-sapil-ink-2",
            description ? "mt-[24px] mb-[8px]" : "mb-[8px]",
          )}
        >
          <span className="font-[600] text-sapil-ink">
            {t("product.quantityToAdd")}
          </span>
          {purchase.inBag > 0 ? (
            <span data-in-bag>
              {t("product.inBagCount", { count: purchase.inBag })}
              <span aria-hidden="true">{" · "}</span>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="cursor-pointer border-0 bg-transparent p-0 text-[14px] text-sapil-ink underline underline-offset-[3px] hover:text-sapil-accent"
              >
                {t("product.viewBag")}
              </button>
            </span>
          ) : null}
        </div>
      ) : null}
      {/* The button keeps its label on one line: below ~200px of room it moves to its own row (SE-7). */}
      <div ref={addRowRef} data-sapil="buy-row" className={cx("flex flex-wrap gap-[12px] items-center", description && purchase.needsAlert && "mt-[24px]")}>
        {purchase.needsAlert && purchase.unavailable ? (
          <button type="button" disabled className={cx(buttonClass("dark"), "flex-[1_1_200px] whitespace-nowrap !h-[58px] !text-[17px] !rounded-[18px] max-900:!text-[15px]")}>
            {t("product.unavailable")}
          </button>
        ) : purchase.needsAlert ? (
          // Out of stock: say so, and offer an email when it's back (as on Swiss Arabian).
          <>
            <p className="basis-full text-[15px] font-[600] text-sapil-sale m-0">{t("product.outOfStock")}</p>
            <SapilStockAlert
              product={product}
              className={cx(buttonClass("dark"), "flex-[1_1_200px] whitespace-nowrap !h-[58px] !text-[17px] !rounded-[18px] max-900:!text-[15px]")}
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
              // The bag already holds the most one order can have: off, and says so (owner, 2026-12-21).
              disabled={purchase.room.full}
              className={cx(
                buttonClass("bag"),
                "flex-[1_1_200px] !h-[58px] !text-[17px] !rounded-[18px] gap-[10px] [&_svg]:w-[20px] [&_svg]:h-[20px] [&_svg]:shrink-0 max-900:!text-[15px] disabled:cursor-not-allowed disabled:opacity-55",
              )}
            >
              <BagIcon />
              <span className="whitespace-nowrap">
                {purchase.room.full && purchase.room.limit != null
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
      <p role="status" className="text-[14px] text-sapil-ink-2 mt-[8px] empty:hidden">
        {status}
      </p>
      {/* "Offers for you" right under Add to bag (owner 2026-12-18; it sat under the price). */}
      <PdpOffers product={product} quantity={purchase.displayQty} />


      {rows.length ? (
        <>
          <h2 className="font-sapil-sans font-[600] text-[16px] leading-normal mt-[22px] mb-[10px]">{t("product.fragranceNotes")}</h2>
          <dl data-sapil="pyramid" className="bg-sapil-white rounded-[24px] px-[20px] py-[6px]">
            {rows.map((row) => (
              <div
                key={row.layer}
                className="grid grid-cols-[120px_minmax(0,1fr)] gap-[16px] items-center py-[14px] border-b border-sapil-line last:border-b-0 max-900:grid-cols-1 max-900:gap-[8px]"
              >
                <dt className="font-[600] text-[15px] leading-[1.2]">
                  {layerLabel[row.layer]}
                  <small className="block font-[400] text-[12px] text-sapil-muted mt-[2px]">{layerHint[row.layer]}</small>
                </dt>
                <dd className="flex flex-wrap gap-[8px]">
                  {row.notes.map((note) => {
                    const tone = noteTone(note);
                    return (
                      <span
                        key={note}
                        style={tintStyle("--nc", tone.color)}
                        className="h-[40px] ps-[10px] pe-[16px] rounded-full bg-[var(--nc)] inline-flex items-center gap-[8px] font-[600] text-[14px]"
                      >
                        <i aria-hidden="true" className="w-[24px] h-[24px] rounded-full bg-sapil-white grid place-items-center not-italic text-[12px] leading-[1] text-sapil-ink-2">
                          {tone.glyph}
                        </i>
                        {note}
                      </span>
                    );
                  })}
                </dd>
              </div>
            ))}
          </dl>
        </>
      ) : null}

      {size || collection || family || moreDetails.length ? (
        <dl className="my-[20px] bg-sapil-white rounded-[24px] px-[20px] py-[4px] shadow-[0_1px_2px_rgba(60,45,30,.05)]">
          {[
            size ? { k: t("product.specSize"), v: size } : null,
            collection
              ? {
                  k: t("product.specCollection"),
                  v: (
                    <SapilLocaleLink href={`/collections/${collection.slug}`} className="hover:text-sapil-accent">
                      {collection.name}
                    </SapilLocaleLink>
                  ),
                }
              : null,
            family ? { k: t("product.specFamily"), v: family } : null,
          ]
            .filter((r): r is NonNullable<typeof r> => Boolean(r))
            .map((r) => (
              <div
                key={String(r.k)}
                className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-[16px] py-[16px] border-b border-sapil-line last:border-b-0 max-900:grid-cols-2"
              >
                <dt className="text-sapil-ink-2 text-[16px]">{r.k}</dt>
                <dd className="font-[600] text-[16px]">{r.v}</dd>
              </div>
            ))}
          {/* Fields the admin adds (Settings → Metafields, website can read it), in the same rows. */}
          <MoreDetailsRows fields={moreDetails} words={moreDetailsWords} classes={SAPIL_MORE_DETAILS_CLASSES} />
        </dl>
      ) : null}

      {leavesLine ? (
        <p data-leaves-on className="m-0 mt-[16px] text-[15px] font-[600] text-sapil-ink">
          {leavesLine}
        </p>
      ) : null}
      {cutoff ? (
        <p data-order-cutoff className="m-0 mt-[16px] text-[15px] font-[600] text-sapil-ink">
          {t("product.cutoff", {
            time: !cutoff.hours
              ? t("product.cutoffMinutes", { minutes: String(cutoff.minutes) })
              : !cutoff.minutes
                ? t("product.cutoffHours", { hours: String(cutoff.hours) })
                : t("product.cutoffHoursMinutes", { hours: String(cutoff.hours), minutes: String(cutoff.minutes) }),
          })}
        </p>
      ) : null}
      <DeliveryPerksList perks={perks} money={money} className="mt-[16px]" />

      {share ? <PdpShare url={share.url} title={product.title} image={share.image} /> : null}
    </div>
  );
}
