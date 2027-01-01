"use client";

import { useBagLineRoom } from "@/features/cart/hooks/useBagLineRoom";
import { PendingPrice } from "@/features/catalog/components/MarkdownPrice";
import { useEffect, useMemo, useState, type ElementType } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import { useLoadedImages } from "@/features/catalog/hooks/useLoadedImages";
import { hoverImageUrl } from "@/features/home/utils/stripImages";
import { useAddToCart } from "@/features/cart";
import type { ProductSummary } from "@/features/catalog/types/product";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { PRODUCT_CARD_ZOOM, ProductCard, QUICK_PILL } from "../../ui";
import { useCartStore } from "@/stores/useCartStore";
import { cartLineForProduct } from "@/features/cart/utils/lineLimit";
import { useRemoveBagLine, useSetBagLineQuantity } from "@/features/cart/hooks/useRemoveBagLine";
import { MinusIcon, PlusIcon } from "../shared/icons";
import { cx, type SapilTint } from "../../ui/shared";
import { useProductDisplayPrice, useProductOffer } from "@/features/promotions/hooks/useProductDisplayPrice";
import { offerLineForCard } from "@/features/promotions/types/discovery";
import { CardRating } from "@/features/catalog/components/CardRating";
import { cardFacts, sizeInPageLanguage } from "@/features/catalog/utils/cardFacts";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { toSapilCardModel, type SapilCardModel } from "./productCardModel";
import { SapilLocaleLink } from "./SapilLocaleLink";
import { SapilQuickView } from "./SapilQuickView";
import { SapilWishlistButton } from "./SapilWishlistButton";
import { SapilStockAlert } from "../product-page/SapilStockAlert";

export type CardImagePriority = "high" | "eager" | "lazy";

/** Who a bottle is for, in the shop's words (as Swiss Arabian's facts line). */
const CARD_WHO = { MEN: "card.for.men", WOMEN: "card.for.women", UNISEX: "card.for.unisex" } as const;

/** Grid columns: 4 → 3 (≤1100px) → 2 (≤900px), inside a 1440px wrap. */
export const SAPIL_CARD_SIZES = "(max-width: 900px) 50vw, (max-width: 1100px) 33vw, 340px";

export type SapilProductCardProps = {
  /** Any shared catalog product (`ProductSummary`, `CatalogProduct`, a merch-rail card …). */
  product: ProductSummary;
  /**
   * First visible row of a page: `"high"` for the likely LCP card, `"eager"`
   * for the rest of that row. Everything else stays `"lazy"` (default).
   */
  imagePriority?: CardImagePriority;
  /** `sizes` of the card image (default: the shop grid). */
  imageSizes?: string;
  /** Replace the two pill tags with these, in blue (note-search hits). */
  highlightTags?: string[];
  /** Show the wishlist heart (default true). */
  wishlist?: boolean;
  /** Show the quick-view button (default true). */
  quickView?: boolean;
  /**
   * Tile colour override (pastel key or CSS colour). The mood band uses white
   * tiles (`var(--sapil-card)`) because its cards sit on a coloured band.
   */
  tile?: SapilTint;
  /** Heading element for the name (default h3). */
  headingLevel?: ElementType;
  className?: string;
  /** The product's offer line from the grid's discovery answer (QA-103): a filled pill by the price. */
  offerLabel?: string | null;
};

/**
 * The card's facts line as words ("EDP", "Unisex", "100 ml"), in the page's language: its type, who it
 * is for and its size, as Swiss Arabian's cards show them. Shared by the card and the search results.
 */
export function useCardFactWords(product: ProductSummary): string[] {
  const locale = useShopLocale();
  const shop = useShopCopy();
  const facts = cardFacts(product);
  return [
    facts.type,
    facts.who ? shop(CARD_WHO[facts.who]) : null,
    facts.size ? sizeInPageLanguage(facts.size, locale) : null,
  ].filter((word): word is string => Boolean(word));
}

/**
 * One-tap "add one to the bag" for a product card or row: `add` is undefined when the
 * product can't be bought; `added` stays true for 1.4s after adding (the green state, as v9).
 */
export function useSapilCardAdd(product: ProductSummary, model: SapilCardModel) {
  const { addToCart } = useAddToCart();
  const [added, setAdded] = useState(false);
  useEffect(() => {
    if (!added) return;
    const id = window.setTimeout(() => setAdded(false), 1400);
    return () => window.clearTimeout(id);
  }, [added]);
  const buyable = !model.unavailable && !model.outOfStock;
  const add = buyable
    ? () => {
        setAdded(true);
        void addToCart({
          sku: product.sku,
          variantId: product.variantId,
          slug: product.slug,
          title: product.title,
          imageUrl: product.imageUrl,
          price: product.price,
          currency: product.currency,
          quantity: 1,
        });
      }
    : undefined;
  return { add, added };
}

/** Eye icon (quick view). */
function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/**
 * The Sapil product card for any page: the design-system `ProductCard` filled
 * from a shared catalog product.
 *
 * - tile: the API's `tileColor`, else the neutral sand tile
 * - −% badge from `compareAtPrice`; "Out of stock" pill when it can't be bought
 * - tags: kind (EDP / Extrait) + who it's for
 * - + button (phones, as v9) adds one to the bag through `useAddToCart` (an "Added to your bag" message with View bag)
 * - wishlist heart (shared wishlist hooks; wrap a grid in `WishlistStatusScope`)
 *   and a quick-view dialog, both at the tile's top corner, shown on hover/focus
 *   on hover screens and always on touch screens
 */
export function SapilProductCard({
  product,
  imagePriority = "lazy",
  imageSizes = SAPIL_CARD_SIZES,
  highlightTags,
  wishlist = true,
  quickView = true,
  tile,
  headingLevel,
  className,
  offerLabel,
}: SapilProductCardProps) {
  const t = useSapilCopy();
  const locale = useShopLocale();
  // This shopper's price: list, markdown and automatic discount by the one rule (D56).
  const price = useProductDisplayPrice(product);
  const model = useMemo(() => toSapilCardModel(product, t, locale, price), [product, t, locale, price]);
  const { add, added } = useSapilCardAdd(product, model);
  // The bag already holds the most one order can have: the Add pill is off and says so (owner, 2026-12-21).
  const room = useBagLineRoom(product);
  const fullLineText =
    room.limitedBy === "LINE_LIMIT"
      ? t("product.lineLimitInBag", { count: room.limit ?? 0 })
      : t("bag.stockLimit", { count: room.limit ?? 0 });
  const [imageFailed, setImageFailed] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  // The pill over the tile (owner 2026-12-30): "Add to bag", and once the bag holds it "− n +" in the
  // same pill. A product that can't be bought keeps the "Shop Now" link to its page.
  const line = useCartStore((state) => cartLineForProduct(state.lines, product));
  const setLineQuantity = useSetBagLineQuantity();
  const removeLine = useRemoveBagLine();
  const inBag = line?.quantity ?? 0;
  const quick = !add ? undefined : inBag > 0 && line ? (
    // A narrow pill centred where "Add to bag" was (owner 2026-12-31): − and + sit by the cursor, not at
    // the card's edges. Centred by both insets with a fixed width (the pill's transform runs its rise).
    <div
      role="group"
      aria-label={t("product.inBagCount", { count: inBag })}
      className={cx(
        QUICK_PILL,
        "!start-0 !end-0 mx-auto w-[148px] !justify-between px-[4px]",
        // Phones have no hover: the pill always shows, filled, a little smaller (owner 2026-12-31).
        "max-749:!flex max-749:!opacity-100 max-749:![transform:none] max-749:!text-sapil-white max-749:before:![transform:translateY(0)_rotate(-4deg)] max-749:w-[128px] max-749:min-h-[40px] max-749:!bottom-[12px]",
      )}
    >
      <button
        type="button"
        aria-label={t("bag.decrease", { name: model.name })}
        onClick={() => (inBag <= 1 ? removeLine(line) : setLineQuantity(line, inBag - 1))}
        className="grid place-items-center w-[40px] h-[40px] rounded-full [&_svg]:w-[16px] [&_svg]:h-[16px] hover:bg-[rgba(255,255,255,.16)]"
      >
        <MinusIcon />
      </button>
      <span aria-live="polite" className="tabular-nums">
        {inBag}
      </span>
      <button
        type="button"
        aria-label={room.full && room.limit != null ? fullLineText : t("bag.increase", { name: model.name })}
        disabled={room.full}
        onClick={() => setLineQuantity(line, inBag + 1)}
        className="grid place-items-center w-[40px] h-[40px] rounded-full [&_svg]:w-[16px] [&_svg]:h-[16px] hover:bg-[rgba(255,255,255,.16)] disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <PlusIcon />
      </button>
    </div>
  ) : (
    // The size of the − 1 + pill that replaces it (owner 2027-01-01), centred where it will be.
    <button
      type="button"
      onClick={add}
      aria-label={t("product.addToBagNamed", { name: model.name })}
      className={cx(QUICK_PILL, "!start-0 !end-0 mx-auto w-[148px]")}
    >
      {t("product.addToBag")}
    </button>
  );

  // The card's facts, stars and offer, as on Swiss Arabian's cards (owner 2026-12-30: "not seeing
  // EDP / sex / ml, no ratings, any sale going on"). The offer comes with the price's batched answer;
  // a list may still pass its own; a card already marked down never names a second percentage.
  const factWords = useCardFactWords(product);
  const ownOffer = offerLineForCard(useProductOffer(product.id), product.markdown ?? null);
  const offerText = offerLabel ?? ownOffer?.badge ?? null;
  const offerTitle = offerLabel ?? ownOffer?.title ?? ownOffer?.badge ?? undefined;
  const meta =
    factWords.length || (product.rating && product.rating.count > 0) ? (
      <div className="flex flex-wrap items-center justify-between gap-x-[8px] gap-y-[2px] mb-[6px] text-[12px] text-sapil-muted">
        {/* The facts are never cut: on a narrow card the stars move to the next line. */}
        {factWords.length ? (
          <p className="m-0 min-w-0 uppercase tracking-[.06em]">
            {factWords.map((word, i) => (
              <span key={word}>
                {i ? " · " : null}
                <bdi>{word}</bdi>
              </span>
            ))}
          </p>
        ) : (
          <span />
        )}
        <CardRating rating={product.rating} />
      </div>
    ) : undefined;

  // The product's second photo on hover, as on Swiss Arabian's cards (owner 2026-12-30, in place of the
  // zoom): only on screens that hover, and only once it has really loaded (many catalog URLs 404).
  const hover = hoverImageUrl(product);
  const loadedImages = useLoadedImages([hover], { hoverOnly: true });
  const showHover = !imageFailed && hover != null && loadedImages.has(hover);

  const image =
    model.image && !imageFailed ? (
      <>
        <MediaImage
          src={model.image}
          alt={t("product.imageAlt", { name: model.name })}
          fill
          sizes={imageSizes}
          loading={imagePriority === "lazy" ? "lazy" : "eager"}
          fetchPriority={imagePriority === "high" ? "high" : undefined}
          onError={() => setImageFailed(true)}
          className={cx(PRODUCT_CARD_ZOOM[model.shape], showHover && "[transition:opacity_.35s] group-hover:opacity-0")}
        />
        {showHover ? (
          <MediaImage
            src={hover}
            alt=""
            aria-hidden="true"
            fill
            sizes={imageSizes}
            loading="lazy"
            // Whole, never cropped, and above the "Shop Now" pill (bottom 20% of the tile).
            className="!object-contain px-[8%] pt-[10%] pb-[22%] opacity-0 [transition:opacity_.35s] group-hover:opacity-100"
          />
        ) : null}
      </>
    ) : (
      <span aria-hidden="true" />
    );

  const actions =
    wishlist || quickView ? (
      <div className="flex flex-col gap-[8px] [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:[transition:opacity_.25s] [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-within:opacity-100 [@media(hover:hover)]:has-[[aria-pressed=true]]:opacity-100">
        {wishlist ? <SapilWishlistButton productId={product.id} name={model.name} /> : null}
        {quickView ? (
          <button
            type="button"
            aria-haspopup="dialog"
            aria-label={t("product.quickViewOf", { name: model.name })}
            onClick={() => setQuickOpen(true)}
            className="grid place-items-center w-[40px] h-[40px] rounded-full bg-sapil-white text-sapil-accent [&_svg]:w-[20px] [&_svg]:h-[20px] [transition:background_.2s,color_.2s] hover:bg-sapil-accent hover:text-sapil-white max-749:hidden"
          >
            <EyeIcon />
          </button>
        ) : null}
      </div>
    ) : undefined;

  return (
    <>
      <ProductCard
        name={model.name}
        href={model.href}
        image={image}
        tile={tile ?? model.tile}
        price={(model.pricePending ? <PendingPrice text={model.price} /> : model.price)}
        was={model.was}
        wasLabel={t("product.was")}
        discountPercent={model.discountPercent != null && model.discountPercent >= 1 ? model.discountPercent : undefined}
        badge={model.outOfStock ? t("product.outOfStock") : undefined}
        // The facts line under the name says the type and who it is for: no pills repeating it.
        tags={highlightTags?.length ? highlightTags.slice(0, 2) : undefined}
        tagsHighlighted={Boolean(highlightTags?.length)}
        shape={model.shape}
        // Phones: the round + adds; once the bag holds it, the − n + pill takes its place.
        onAdd={inBag > 0 && line ? undefined : add}
        added={added}
        quickLabel={t("product.shopNow")}
        quick={quick}
        viewLabel={t("product.viewProduct", { name: model.name })}
        // Phones: a + in a circle, not the word "Add" (owner 2026-12-30); its label says what it adds,
        // and when the bag already holds the most one order can have it is off and says why.
        addLabel={room.full && room.limit != null ? fullLineText : t("product.addToBagNamed", { name: model.name })}
        fullText={room.full && room.limit != null ? fullLineText : undefined}
        actions={actions}
        offer={
          offerText && !model.outOfStock ? (
            <span
              title={offerTitle}
              className="inline-block max-w-full truncate rounded-full bg-sapil-accent px-[10px] py-[3px] text-[12px] font-[500] leading-[1.3] text-sapil-white"
            >
              <bdi>{offerText}</bdi>
            </span>
          ) : undefined
        }
        meta={meta}
        footer={
          model.outOfStock && !model.unavailable ? (
            <SapilStockAlert
              compact
              product={product}
              className="mt-[6px] text-[13px] font-[500] text-sapil-accent underline underline-offset-[3px] hover:text-sapil-ink"
            />
          ) : undefined
        }
        headingLevel={headingLevel}
        LinkComponent={SapilLocaleLink}
        className={cx(className)}
      />
      {quickView && quickOpen ? (
        <SapilQuickView
          product={product}
          model={model}
          open={quickOpen}
          onClose={() => setQuickOpen(false)}
          onAdd={add}
        />
      ) : null}
    </>
  );
}
