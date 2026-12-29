"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bell, Check, ChevronDown, Minus, Plus, Star, X } from "lucide-react";
import { NoteIcon, notePhoto } from "./noteIcon";
import { MediaImage } from "@/components/ui/MediaImage";
import { useAddToCart } from "@/features/cart";
import { setQuantityOptimistic } from "@/features/cart/api/optimisticCart";
import { useBagLineRoom } from "@/features/cart/hooks/useBagLineRoom";
import { isRemoteLine, useTakeOneFromBag } from "@/features/cart/hooks/useRemoveBagLine";
import { cartLineForProduct, lineFullNote } from "@/features/cart/utils/lineLimit";
import { ShopperPrice } from "@/features/catalog/components/ShopperPrice";
import { StockAlertButton } from "@/features/catalog/components/pdp/StockAlertButton";
import type { CatalogProduct } from "@/features/catalog/constants/catalogProducts";
import { PRODUCT_BADGE_LABEL } from "@/features/catalog/constants/productBadges";
import { useCardBottles } from "@/features/catalog/hooks/useCardBottles";
import { cardFacts } from "@/features/catalog/utils/cardFacts";
import { OfferLineMark } from "@/features/promotions/components/OfferLineMark";
import { useProductDisplayPrice } from "@/features/promotions/hooks/useProductDisplayPrice";
import { WishlistHeartButton } from "@/features/wishlist/components/WishlistHeartButton";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { roundMoney } from "@/lib/format/money";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { titleWords } from "@/lib/i18n/wordCase";
import { useCartStore } from "@/stores/useCartStore";
import { cardName, cardOfferPlain, cardPhotoPill, cardTags } from "@/styles/productCard";

type Pyramid = { Top: string[]; Heart: string[]; Base: string[] };

/**
 * What a card shows beyond today's product list, read from the product's own page here: its real stars and
 * notes. `offer`: the shop's own offer line. `sampleSizes`: five made-up sizes, to see a long list.
 */
export type CardExtras = {
  rating?: { average: number; count: number } | null;
  notes?: string[];
  /** The same notes in English: a note's picture is found by its English name. */
  noteKeys?: string[];
  pyramid?: Pyramid | null;
  offer?: string | null;
  offerPercent?: number | null;
  sampleSizes?: boolean;
  /** A sample without a promotion: the shop's own price before (an automatic offer) stays hidden. */
  noPriceBefore?: boolean;
};
type CardProps = { product: CatalogProduct & CardExtras };
type Choice = { key: string; label: string; product: CatalogProduct };
type Bottles = { choices: Choice[]; chosen: string; shown: CatalogProduct & CardExtras; choose: (key: string) => void };

const tile = "relative isolate overflow-hidden bg-white bg-[image:var(--tile-product,none)]";
const photo = "size-full object-contain mix-blend-multiply";
/** On phones the photo is taller than the bottle needs and the bottle stands at its foot: the badges have the room above it. */
const tall = "max-[767px]:aspect-[3/4] max-[767px]:[&_img]:object-bottom max-[767px]:[&_img]:pb-4";
/** With a mouse the second photo is often the box, as wide as the card: the badges step aside for it. */
const stepAside = "transition-opacity duration-300 [@media(hover:hover)]:min-[768px]:group-hover:opacity-0";
const zoom = "transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none";
const name = "m-0 line-clamp-2 font-[family-name:var(--font-display)] text-body leading-[1.3] text-[var(--ink)] max-[767px]:text-label";
const focus = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-copper";

const waits = (p: CatalogProduct) => p.price == null || p.isSellable === false || p.inStock === false;

/** "EDP 75ML", "12ML" → "75ML", "12ML" when the volumes alone tell them apart: more fit in one row. */
function volumesOnly(labels: string[]): string[] {
  const volumes = labels.map((label) => label.match(/\d+(?:\.\d+)?\s*ml/i)?.[0].replace(/\s+/g, "") ?? null);
  return volumes.every(Boolean) && new Set(volumes).size === labels.length ? (volumes as string[]) : labels;
}

/** Made up, and under the product's real offer price: the shop would show that instead of a higher one. */
const PRETEND_SIZES = [
  { label: "12ML", price: 60 },
  { label: "25ML", price: 95 },
  { label: "50ML", price: 130 },
  { label: "75ML", price: 170 },
  { label: "100ML", price: 200 },
];

function useBottles(product: CatalogProduct & CardExtras): Bottles {
  const linked = useCardBottles(product);
  const [pretend, setPretend] = useState("50ML");
  if (product.sampleSizes) {
    const choices = PRETEND_SIZES.map(({ label, price }) => ({
      key: label,
      label,
      product: {
        ...product,
        price,
        markdown: product.markdown && { ...product.markdown, compareAtPrice: roundMoney(price / (1 - product.markdown.percentOff / 100), product.currency) },
      },
    }));
    return { choices, chosen: pretend, shown: choices.find((c) => c.key === pretend)!.product, choose: setPretend };
  }
  const labels = volumesOnly(linked.choices.map((choice) => choice.label));
  return {
    choices: linked.choices.map((choice, i) => ({ key: choice.product.id, label: labels[i], product: choice.product as CatalogProduct })),
    chosen: linked.shown.id,
    shown: linked.shown,
    choose: linked.choose,
  };
}

/** The bag's own rules (limits, optimistic updates), as the shop's Add button uses them. */
function useBag(product: CatalogProduct) {
  const t = useShopCopy();
  const { addToCart } = useAddToCart();
  const line = useCartStore((state) => cartLineForProduct(state.lines, product));
  const updateLocal = useCartStore((state) => state.updateQuantity);
  const takeOne = useTakeOneFromBag();
  const room = useBagLineRoom(product);
  return {
    line,
    room,
    fullNote: lineFullNote(room, t),
    add: (quantity = 1) =>
      void addToCart({
        sku: product.sku,
        variantId: product.variantId,
        slug: product.slug,
        title: product.title,
        imageUrl: product.imageUrl,
        price: product.price,
        currency: product.currency,
        quantity,
      }),
    more: () => {
      if (!line) return;
      if (isRemoteLine(line)) setQuantityOptimistic(line.variantId, line.quantity + 1);
      else updateLocal(line.variantId, line.quantity + 1);
    },
    less: () => line && takeOne(line),
  };
}


const hoverScreen = "(hover: hover) and (pointer: fine) and (min-width: 768px)";

/** The main photo; with a mouse, hovering the card fades to the product's second one (once it has loaded). */
function Photo({ product, className = photo }: CardProps & { className?: string }) {
  const mouse = useMediaQuery(hoverScreen);
  const [failed, setFailed] = useState<string | null>(null);
  const [ready, setReady] = useState<string | null>(null);
  const second = (product.imageUrls ?? []).find((src) => src && src !== product.imageUrl);
  if (!product.imageUrl || failed === product.imageUrl) return null;
  const swaps = mouse && second && ready === second;
  return (
    // Not positioned with a z-index: that would stop the photo's white from being multiplied away.
    <span className="relative block size-full">
      <MediaImage
        className={`${className} ${swaps ? "duration-500! [transition-property:opacity,transform]! group-hover:opacity-0" : ""}`}
        src={product.imageUrl}
        alt=""
        width={600}
        height={600}
        sizes="(max-width: 1023px) 50vw, 290px"
        onError={() => setFailed(product.imageUrl ?? null)}
      />
      {mouse && second ? (
        <MediaImage
          className={`absolute inset-0 size-full object-contain mix-blend-multiply transition-opacity duration-500 motion-reduce:transition-none ${swaps ? "opacity-0 group-hover:opacity-100" : "opacity-0"}`}
          src={second}
          alt=""
          width={600}
          height={600}
          sizes="290px"
          onLoad={() => setReady(second)}
        />
      ) : null}
    </span>
  );
}

function ProductLink({ product, className, children }: CardProps & { className?: string; children: ReactNode }) {
  return (
    <LocaleLink className={className} href={`/products/${product.slug}`}>
      {children}
    </LocaleLink>
  );
}

/*
 * Every tag has ONE place, so none sits on another:
 * - the photo's top start corner: all the product's badges, one under the other;
 * - its top end corner: the heart; its foot: the stars;
 * - under the price: the offer or bundle, on a second line when a phone card needs it;
 * - by the name: the type, who it is for, and the main notes.
 */
function PriceLine({ product, className = "" }: CardProps & { className?: string }) {
  const t = useShopCopy();
  return (
    <p className={`m-0 flex min-w-0 flex-wrap items-baseline gap-x-2 text-label font-semibold text-[var(--ink)] max-[767px]:gap-x-1.5 max-[767px]:text-caption [&_[data-markdown]]:contents [&_[data-promo-price-pair]]:contents ${className}`}>
      <ShopperPrice product={product} unavailable={t("cart.unavailable.UNAVAILABLE")} showPercent={false} />
    </p>
  );
}

function usePercent(product: CatalogProduct) {
  const shown = useProductDisplayPrice(product);
  return shown?.percentOff ?? shown?.promoPercent ?? 0;
}

/** The offer or bundle, one line. Always a box, empty without an offer: it keeps its line in the row. */
function OfferLine({ product, className = "" }: CardProps & { className?: string }) {
  const percent = usePercent(product);
  // "25% off" next to "-25%" says it twice.
  const offer = waits(product) || (percent > 0 && product.offerPercent === percent) ? null : product.offer;
  return (
    <div className={`min-w-0 max-w-full ${className}`}>
      {offer ? (
        <p className={cardOfferPlain} title={offer}>
          <OfferLineMark />
          <span dir="auto" className="line-clamp-2 text-start">{offer}</span>
        </p>
      ) : null}
    </div>
  );
}

/*
 * The cards of one row share their lines (subgrid): photo, tag, name, stars, price, offer, sizes and
 * button each start at one level, and a line is only as high as the tallest card in that row needs.
 * So every card renders the same number of lines, empty ones included.
 */
const card = "group relative grid min-w-0 grid-rows-subgrid gap-y-0";

/** "★ 4.7 (27)" on the photo, as Ajmal shows it. */
function Stars({ product, className = "absolute inset-s-2.5 bottom-2 max-[767px]:inset-s-1 max-[767px]:bottom-1", short = false }: CardProps & { className?: string; short?: boolean }) {
  if (!product.rating) return null;
  return (
    <span className={`pointer-events-none z-[5] inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-caption text-[var(--ink)] ${className}`}>
      <Star size={12} className="fill-copper text-copper" aria-hidden="true" />
      <bdi dir="ltr">
        {product.rating.average.toFixed(1)}
        {short ? null : <span className="text-[var(--ink-2)]"> ({product.rating.count})</span>}
      </bdi>
    </span>
  );
}

/** "EDP · Unisex": the type and who it is for. The size has its own place (the size row), or stands last here: as a word, or as `sizeButton`. */
function Facts({ product, className = "", withSize = false, sizeButton = null }: CardProps & { className?: string; withSize?: boolean; sizeButton?: ReactNode }) {
  const t = useShopCopy();
  const type = product.formatLabel?.match(/^\s*(EDP|EDT|EDC|CPO|EXTRAIT)\b/i)?.[1]?.toUpperCase();
  const who = { MEN: t("subs.audience.men"), WOMEN: t("subs.audience.women"), UNISEX: "Unisex" };
  const words = [type, product.targetGender ? who[product.targetGender] : null, withSize && !sizeButton ? onlySize(product) : null].filter(Boolean);
  return (
    <p className={`m-0 text-caption text-[var(--ink-2)] ${className}`}>
      {/* Each word on its own, so an Arabic word does not split "100ML" beside it. */}
      {words.map((word, i) => (
        <span key={word}>
          {i ? " · " : null}
          <bdi>{word}</bdi>
        </span>
      ))}
      {sizeButton && words.length ? " · " : null}
      {sizeButton}
    </p>
  );
}

/** "Honey · Cinnamon · Leather": one note from each part of the scent. */
function NoteWords({ product, className = "" }: CardProps & { className?: string }) {
  return (
    <p className={`m-0 line-clamp-2 text-caption text-copper max-[767px]:line-clamp-3 ${className}`}>
      {product.notes?.length ? <bdi>{product.notes.join(" · ")}</bdi> : null}
    </p>
  );
}

/**
 * The three notes, each with its photo (a drawing where we have no photo of it). A column is never
 * narrower than its longest word, and on a narrow card the words get smaller, so names do not touch.
 */
function NotePictures({ product, className = "", oneLine = false }: CardProps & { className?: string; oneLine?: boolean }) {
  if (!product.notes?.length) return <div className={className} />;
  return (
    <div className={`@container ${className}`}>
      <ul className={`m-0 list-none justify-evenly gap-x-1.5 p-0 text-center ${oneLine ? "grid grid-cols-[repeat(3,minmax(0,max-content))]" : "flex"}`}>
        {product.notes.slice(0, 3).map((note) => (
          <li key={note} className={`flex min-w-0 flex-col items-center ${oneLine ? "" : "flex-[0_1_33%]"}`}>
            <NotePicture note={note} />
            <bdi title={oneLine ? note : undefined} className={`mt-1 ${oneLine ? "block max-w-full truncate" : "line-clamp-3"} text-[length:clamp(0.625rem,5.4cqi,var(--text-caption))] leading-[1.3] text-[var(--ink-2)]`}>{note}</bdi>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NotePicture({ note, size = "size-11" }: { note: string; size?: string }) {
  const photo = notePhoto(note);
  return (
    <span className={`grid ${size} shrink-0 place-items-center overflow-hidden rounded-full bg-white text-copper`}>
      {photo ? (
        <MediaImage src={photo} alt="" width={44} height={44} className="size-[82%] object-contain" />
      ) : (
        <NoteIcon note={note} />
      )}
    </span>
  );
}

function Meta({ product, className = "" }: CardProps & { className?: string }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <Facts product={product} />
      <NoteWords product={product} className="mt-0.5" />
    </div>
  );
}

/** The same button as a round bell, where only a small + would be. */
function NotifyRound({ product }: CardProps) {
  return (
    <div className="relative size-10 shrink-0 text-[var(--ink)] hover:text-copper [&>button]:pointer-events-auto! [&>button]:static! [&>button]:size-10! [&>button]:min-h-0! [&>button]:max-w-none! [&>button]:translate-none! [&>button]:overflow-hidden! [&>button]:border-[var(--ink)]! [&>button]:bg-transparent! [&>button]:p-0! [&>button]:text-transparent! [&>button]:opacity-100! [&>button]:shadow-none!">
      <StockAlertButton product={product} appearance="card" />
      <Bell size={16} className="pointer-events-none absolute inset-0 m-auto" aria-hidden="true" />
    </div>
  );
}

/** "Notify me" where the Add control would be, for a product that cannot be bought now. */
function NotifyMe({ product }: CardProps) {
  return (
    <div className="[&>button]:pointer-events-auto! [&>button]:static! [&>button]:mx-auto [&>button]:max-w-full! [&>button]:translate-none! [&>button]:border-[var(--ink)]! [&>button]:bg-transparent! [&>button]:px-3! [&>button]:text-[var(--ink)]! [&>button]:opacity-100! [&>button]:shadow-none!">
      <StockAlertButton product={product} appearance="card" />
    </div>
  );
}

/** The heart on a light circle, so it is seen on any photo. */
function Heart({ product }: CardProps) {
  return (
    <div className="[&_button]:rounded-full! [&_button]:border! [&_button]:border-solid! [&_button]:border-[var(--line)]! [&_button]:bg-white/90! [&_button]:text-[var(--ink)]! [&_button]:shadow-none! [&_button:hover]:text-copper! [&_button[aria-pressed=true]]:text-copper!">
      <WishlistHeartButton productId={product.id} productName={product.title} />
    </div>
  );
}

/** The last line of a calm card: the size (a press opens them all) and a +. */
function SizeAndPlus({ bottles, listOpen, onOpen, className }: { bottles: Bottles; listOpen: boolean; onOpen: () => void; className: string }) {
  const { shown } = bottles;
  return (
    <div className={`flex items-center justify-between gap-1 self-end border-0 border-t border-solid border-[var(--line)] pt-1.5 ${className}`}>
      {bottles.choices.length > 1 ? (
        <button
          type="button"
          className={`flex h-10 min-w-0 cursor-pointer items-center gap-0.5 border-0 bg-transparent p-0 text-caption font-semibold whitespace-nowrap text-[var(--ink)] ${focus}`}
          aria-expanded={listOpen}
          onClick={onOpen}
        >
          <bdi>{bottles.choices.find((choice) => choice.key === bottles.chosen)?.label}</bdi>
          <ChevronDown size={12} className="shrink-0" aria-hidden="true" />
        </button>
      ) : (
        <bdi className="text-caption whitespace-nowrap text-[var(--ink-2)]">{onlySize(shown)}</bdi>
      )}
      <div className="[&>div]:w-[4.75rem]!">
        <PlusOrCount product={shown} />
      </div>
    </div>
  );
}

/** All the product's badges: the stock first, then New / Best Seller, then "30% off". `onlyFirst`: just the first. */
function Badges({ product, inline = false, onlyFirst = false }: CardProps & { inline?: boolean; onlyFirst?: boolean }) {
  const t = useShopCopy();
  const percent = usePercent(product);
  const soldOut = waits(product);
  const pill = cardPhotoPill;
  return (
    <div className={`flex items-start gap-1 ${inline ? "flex-wrap" : "flex-col"} ${onlyFirst ? "[&>span:not(:first-child)]:hidden" : ""}`}>
      {soldOut ? <span className={`${pill} bg-[var(--ink)] text-white`}>{t("cart.unavailable.OUT_OF_STOCK")}</span> : null}
      {product.merchBadge ? (
        <span className={`${pill} bg-white text-copper outline-1 -outline-offset-1 outline-copper`}>{t(PRODUCT_BADGE_LABEL[product.merchBadge])}</span>
      ) : null}
      {percent > 0 && !soldOut ? <span className={`${pill} bg-copper font-normal! text-white`}>{t("promo.percentOff", { percent })}</span> : null}
    </div>
  );
}

function PhotoTop({ product, stars }: CardProps & { stars?: string }) {
  return (
    <>
      <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-[5] flex items-start justify-between gap-1 max-[767px]:inset-x-1.5 max-[767px]:top-1.5 [&_button]:pointer-events-auto">
        <div className={stepAside}>
          <Badges product={product} />
        </div>
        <Heart product={product} />
      </div>
      <Stars product={product} className={stars} />
    </>
  );
}

/**
 * The sizes, always ONE row however many there are: as many cells as fit (4, on phones 3); with more,
 * the last cell is "+3", which opens the full list over the photo. The chosen size is always in view.
 */
/** The volume of a product with one size ("100ML", "100 مل"), or null: read as the shop's own cards read it. */
const onlySize = (p: CatalogProduct) => cardFacts({ formatLabel: p.formatLabel, targetGender: null }).size;

/** One size: said in the same place as the choices, so no card has a hole there. */
function OnlySize({ product }: CardProps) {
  const size = onlySize(product);
  // Always a box: it keeps its line in the row, so the button under it stays level with its neighbours.
  return (
    <span className="grid min-h-9 content-center justify-items-start text-caption text-[var(--ink-2)]">
      <bdi>{size}</bdi>
    </span>
  );
}

function SizeRow({ bottles, look, onMore, tight = false }: { bottles: Bottles; look: "cells" | "words"; onMore: () => void; tight?: boolean }) {
  const t = useShopCopy();
  const phone = useMediaQuery("(max-width: 767px)");
  const { choices, chosen, choose } = bottles;
  if (!choices.length) return <OnlySize product={bottles.shown} />;
  const cells = phone || (tight && choices.length > 3) ? 3 : 4;
  const fits = choices.length <= cells;
  let visible = fits ? choices : choices.slice(0, cells - 1);
  const picked = choices.find((choice) => choice.key === chosen);
  if (picked && !visible.includes(picked)) visible = [...visible.slice(0, -1), picked];
  const hidden = choices.length - visible.length;
  const withPrice = look === "cells";
  // Three prices do not fit a phone card: the price above follows the choice, the full list has them all.
  const showPrice = withPrice && !(phone && choices.length > 2);
  const cell = withPrice
    ? `flex min-h-11 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center border-0 border-b-2 border-transparent bg-transparent p-0 text-caption leading-[1.35] text-[var(--ink-2)] hover:text-[var(--ink)] aria-pressed:border-copper aria-pressed:text-[var(--ink)] ${focus}`
    : `min-h-9 cursor-pointer border-0 bg-transparent p-0 text-caption whitespace-nowrap text-[var(--ink-2)] underline-offset-[6px] hover:text-copper aria-pressed:font-semibold aria-pressed:text-[var(--ink)] aria-pressed:underline aria-pressed:decoration-copper ${focus}`;
  return (
    <div className={withPrice ? "flex" : "flex gap-3.5 max-[767px]:gap-2.5"} role="group" aria-label={t("pdp.otherBottles.title")}>
      {visible.map((choice) => (
        <button key={choice.key} type="button" className={cell} aria-pressed={choice.key === chosen} onClick={() => choose(choice.key)}>
          <bdi className="whitespace-nowrap">{choice.label}</bdi>
          {showPrice ? (
            <span className="font-semibold text-[var(--ink)] [&_s]:hidden">
              <WholePrice product={choice.product} />
            </span>
          ) : null}
        </button>
      ))}
      {hidden > 0 ? (
        <button type="button" className={`${cell} font-semibold`} aria-label={t("seoText.showMore")} onClick={onMore}>
          <bdi dir="ltr">{`+${hidden}`}</bdi>
        </button>
      ) : null}
    </div>
  );
}

function WholePrice({ product }: CardProps) {
  return <ShopperPrice product={product} showPercent={false} />;
}

/** Every size with its price, over the photo; it scrolls inside when the list is long. */
function SizeList({ bottles, onClose }: { bottles: Bottles; onClose: () => void }) {
  const t = useShopCopy();
  return (
    <div
      className="absolute inset-0 z-[8] flex flex-col bg-white p-4 max-[767px]:p-2.5"
      role="group"
      aria-label={t("pdp.otherBottles.title")}
      onKeyDown={(event) => event.key === "Escape" && onClose()}
    >
      <div className="mb-1 flex items-center justify-between text-start text-caption leading-tight font-semibold text-[var(--ink)]">
        {t("pdp.otherBottles.title")}
        <button type="button" autoFocus className={`-me-2 grid size-9 cursor-pointer place-items-center border-0 bg-transparent p-0 ${focus}`} aria-label={t("stockAlert.close")} onClick={onClose}>
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {bottles.choices.map((choice) => (
          <button
            key={choice.key}
            type="button"
            className={`flex min-h-10 w-full cursor-pointer items-center gap-2 border-0 border-t border-solid border-[var(--line)] bg-transparent p-0 text-caption text-[var(--ink)] hover:text-copper ${focus}`}
            aria-pressed={choice.key === bottles.chosen}
            onClick={() => {
              bottles.choose(choice.key);
              onClose();
            }}
          >
            <bdi>{choice.label}</bdi>
            {choice.key === bottles.chosen ? <Check size={14} className="text-copper" aria-hidden="true" /> : null}
            <span className="ms-auto font-semibold [&_s]:hidden">
              <WholePrice product={choice.product} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Count({
  label,
  value,
  onLess,
  onMore,
  lessOff = false,
  moreOff = false,
  className,
}: {
  label: string;
  value: number;
  onLess: () => void;
  onMore: () => void;
  lessOff?: boolean;
  moreOff?: boolean;
  className: string;
}) {
  const t = useShopCopy();
  const step = `grid h-full min-w-0 flex-1 cursor-pointer place-items-center border-0 bg-transparent p-0 text-current disabled:cursor-default disabled:opacity-30 ${focus}`;
  return (
    <div className={`flex items-center ${className}`} role="group" aria-label={`${t("pdp.quantity")}: ${label}`}>
      <button type="button" className={step} disabled={lessOff} aria-label={t("cart.line.decreaseNamed", { name: label })} onClick={onLess}>
        <Minus size={14} aria-hidden="true" />
      </button>
      <span className="min-w-4 text-center text-label font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" className={step} disabled={moreOff} aria-label={t("cart.line.increaseNamed", { name: label })} onClick={onMore}>
        <Plus size={14} aria-hidden="true" />
      </button>
    </div>
  );
}

/** A small + that opens into - 1 + once the bag holds the product. */
/** Always as wide as the open count, so nothing on the card moves or is covered when + becomes "- 1 +". */
function PlusOrCount({ product }: CardProps) {
  return (
    <div className="flex h-10 w-[5.75rem] items-center justify-end max-[767px]:w-[5.25rem]">
      <PlusCountOrBell product={product} />
    </div>
  );
}

function PlusCountOrBell({ product }: CardProps) {
  const t = useShopCopy();
  const bag = useBag(product);
  const label = titleWords(product.title);
  if (waits(product)) return <NotifyRound product={product} />;
  if (bag.line) {
    return (
      <Count
        label={label}
        value={bag.line.quantity}
        onLess={bag.less}
        onMore={bag.more}
        moreOff={bag.room.full}
        className="h-10 w-full rounded-full bg-copper text-white"
      />
    );
  }
  return (
    <button
      type="button"
      className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-copper p-0 text-white transition-colors hover:bg-copper-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
      aria-label={`${t("addToBag")}: ${label}`}
      onClick={() => bag.add()}
    >
      <Plus size={16} aria-hidden="true" />
    </button>
  );
}

/**
 * 2. Built like Ajmal's card: one rounded panel, the bottle rising out of its top, everything centred, the
 * type and who it is for above the name, three notes under the price. On hover the notes give their place
 * to the sizes and the quantity. A tablet has no hover: the notes are words and the controls always there.
 * A phone has its own lighter card.
 */
export function RisingBottleCard({ product }: CardProps) {
  const phone = useMediaQuery("(max-width: 767px)");
  return phone ? <RisingBottlePhone product={product} /> : <RisingBottleWide product={product} />;
}

/** The name and the price look as on the site's own card (owner, 2026-12-28). */
const risingName = `${cardName} my-0!`;
const risingPrice = "justify-center text-caption! text-copper!";

/**
 * The phone card: a photo to swipe (a phone cannot hover to the ingredients picture), one badge, the name,
 * the notes as small photos with their names under them, the price, and one last line with the size and a +.
 */
function RisingBottlePhone({ product }: CardProps) {
  const bottles = useBottles(product);
  const { shown } = bottles;
  const [listOpen, setListOpen] = useState(false);
  return (
    <li className={`${card} row-span-6 mb-5`}>
      <div className="absolute inset-0 mt-[24%] rounded-[12px] bg-white bg-[image:var(--tile-product,none)]" />
      <div className="relative row-span-6 grid grid-cols-[minmax(0,1fr)] grid-rows-subgrid gap-y-0 px-3 pb-2 text-center">
        <div className="relative aspect-square w-full">
          <Photos key={shown.id} product={shown} marks="inset-x-[32%]" />
        </div>
        <div className="pointer-events-none absolute inset-e-1.5 top-0 z-[7] mt-[calc(24%+0.375rem)] [&_button]:pointer-events-auto">
          <Heart product={shown} />
        </div>
        <div className="mt-2.5 flex items-center justify-center gap-1">
          <Badges product={shown} inline onlyFirst />
          <Stars product={shown} className="px-0! bg-transparent!" short />
        </div>
        <ProductLink product={shown} className="mt-1.5">
          <p className={risingName}>{titleWords(shown.title)}</p>
        </ProductLink>
        <div className="mt-1.5 text-caption leading-[1.35] text-[var(--ink-2)]">
          {shown.notes?.length ? (
            <>
              <div className="flex justify-center gap-1.5" aria-hidden="true">
                {shown.notes.slice(0, 3).map((note) => (
                  <NotePicture key={note} note={note} size="size-8" />
                ))}
              </div>
              <p className="mt-1 mb-0 line-clamp-3 text-balance">
                <bdi>{shown.notes.join("\u00a0· ")}</bdi>
              </p>
            </>
          ) : null}
        </div>
        <div className="mt-1.5">
          <PriceLine product={shown} className={risingPrice} />
          <OfferLine product={shown} className="[&_p]:justify-center" />
        </div>
        <SizeAndPlus bottles={bottles} listOpen={listOpen} onOpen={() => setListOpen(true)} className="mt-2" />
        {listOpen ? (
          <div className="absolute inset-0 z-[8] mt-[24%] overflow-hidden rounded-[12px] text-start">
            <SizeList bottles={bottles} onClose={() => setListOpen(false)} />
          </div>
        ) : null}
      </div>
    </li>
  );
}

function RisingBottleWide({ product }: CardProps) {
  const bottles = useBottles(product);
  const { shown } = bottles;
  const [listOpen, setListOpen] = useState(false);
  return (
    // The panel is a ground that starts lower than the photo, so the photo keeps its full height in its row.
    // No `isolate` or z-index around the photo: its white is multiplied onto the panel AND the page above it.
    <li className={`${card} row-span-7 mb-8`}>
      <div className="absolute inset-0 mt-[24%] rounded-[12px] bg-white bg-[image:var(--tile-product,none)]" />
      <div className="relative row-span-7 grid grid-cols-[minmax(0,1fr)] grid-rows-subgrid justify-items-center gap-y-0 px-4 pb-3 text-center">
        <ProductLink product={shown} className="-mb-3 block aspect-square w-full max-w-[17rem]">
          <Photo
            product={shown}
            className={photo}
          />
        </ProductLink>
        <div className="pointer-events-none absolute inset-x-2 top-0 z-[5] mt-[calc(24%+0.5rem)] flex items-start justify-between [&_button]:pointer-events-auto">
          <div className={stepAside}>
            <Badges product={shown} />
          </div>
          <Heart product={shown} />
        </div>
        <div className="relative grid content-start justify-items-center gap-1">
          <Stars product={shown} className="" />
          <Facts product={shown} />
        </div>
        <ProductLink product={shown} className="-mx-2 mt-1">
          <p className={risingName}>{titleWords(shown.title)}</p>
        </ProductLink>
        <PriceLine product={shown} className={`mt-1 ${risingPrice}`} />
        <OfferLine product={shown} />
        <NoteWords product={shown} className="mt-1 hidden [@media(hover:none)]:[display:-webkit-box]" />
        <div className="mt-2 grid w-full items-center">
          <NotePictures
            product={shown}
            oneLine
            className="pointer-events-none col-start-1 row-start-1 w-full self-start pt-1 transition-opacity duration-200 group-focus-within:opacity-0 group-hover:opacity-0 [@media(hover:none)]:hidden"
          />
          <div className="col-start-1 row-start-1 grid gap-2 opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
            <div className="flex min-h-11 w-full items-center justify-center [&>div]:w-full">
              <SizeRow bottles={bottles} look="cells" tight onMore={() => setListOpen(true)} />
            </div>
            {waits(shown) ? <NotifyMe product={shown} /> : <CountAndAdd key={shown.id} product={shown} />}
          </div>
        </div>
        {listOpen ? (
          <div className="absolute inset-0 z-[8] mt-[24%] overflow-hidden rounded-[12px] text-start">
            <SizeList bottles={bottles} onClose={() => setListOpen(false)} />
          </div>
        ) : null}
      </div>
    </li>
  );
}

function CountAndAdd({ product }: CardProps) {
  const t = useShopCopy();
  const bag = useBag(product);
  const [quantity, setQuantity] = useState(1);
  const left = bag.room.limit == null ? Infinity : Math.max(0, bag.room.limit - bag.room.inBag);
  const count = Math.max(1, Math.min(quantity, left));
  const label = titleWords(product.title);
  return (
    <div className="flex gap-2 max-[767px]:gap-1.5">
      <Count
        label={label}
        value={count}
        onLess={() => setQuantity(count - 1)}
        onMore={() => setQuantity(count + 1)}
        lessOff={count <= 1}
        moreOff={count >= left}
        className="h-11 min-w-0 flex-[1.3] rounded-full border border-solid border-copper px-1 text-copper"
      />
      <button
        type="button"
        className="h-11 min-w-0 flex-1 cursor-pointer rounded-full border-0 bg-copper px-1 text-caption font-semibold text-white transition-colors hover:bg-copper-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:cursor-default disabled:opacity-60"
        disabled={left <= 0}
        aria-label={`${t("addToBag")}: ${label}`}
        onClick={() => {
          bag.add(count);
          setQuantity(1);
        }}
      >
        {bag.fullNote ?? <span>{t("addToBagShort")}</span>}
      </button>
    </div>
  );
}

/** "Notify me" as the bag line's own words and height, with a bell where the + is. */
function NotifyLine({ product }: CardProps) {
  return (
    <div className="relative flex h-11 items-center text-copper hover:text-copper-deep [&>button]:pointer-events-auto! [&>button]:static! [&>button]:h-11! [&>button]:min-h-0! [&>button]:w-full! [&>button]:max-w-none! [&>button]:translate-none! [&>button]:justify-start! [&>button]:border-0! [&>button]:bg-transparent! [&>button:hover]:bg-transparent! [&>button:hover]:text-current! [&>button]:p-0! [&>button]:text-start! [&>button]:text-caption! [&>button]:font-semibold! [&>button]:tracking-normal! [&>button]:text-current! [&>button]:opacity-100! [&>button]:shadow-none!">
      <StockAlertButton product={product} appearance="card" />
      <Bell size={16} className="pointer-events-none absolute inset-e-0" aria-hidden="true" />
    </div>
  );
}

/** The last line of a narrow card: "Add to bag +", which becomes "- 1 +" in the same place and height. */
function BagLine({ product, className = "" }: CardProps & { className?: string }) {
  const t = useShopCopy();
  const bag = useBag(product);
  const label = titleWords(product.title);
  return (
    <div className={`grid min-h-[2.8125rem] items-center border-0 border-t border-solid border-[var(--line)] ${className}`}>
      {waits(product) ? (
        <NotifyLine product={product} />
      ) : bag.line ? (
        <Count label={label} value={bag.line.quantity} onLess={bag.less} onMore={bag.more} moreOff={bag.room.full} className="h-11 w-full text-copper" />
      ) : (
        <button
          type="button"
          className={`flex h-11 w-full cursor-pointer items-center justify-between border-0 bg-transparent p-0 text-caption font-semibold text-copper hover:text-copper-deep ${focus}`}
          aria-label={`${t("addToBag")}: ${label}`}
          onClick={() => bag.add()}
        >
          {t("addToBag")}
          <Plus size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** 3. One object: the name above the bottle, size and price under it, all on the same ground. */
export function LabelCard({ product }: CardProps) {
  const bottles = useBottles(product);
  const { shown } = bottles;
  const [listOpen, setListOpen] = useState(false);
  return (
    <li className={`${card} ${tile} row-span-8 mb-8 grid-cols-[minmax(0,1fr)_auto] rounded-[2px] p-3 pb-0 max-[767px]:p-3 max-[767px]:pb-1`}>
      <div className="min-h-8 pb-1.5 min-[768px]:pb-1">
        <Badges product={shown} inline />
      </div>
      <div className="-me-2 -mt-1.5">
        <Heart product={shown} />
      </div>
      <ProductLink product={shown} className="col-span-2">
        <p className={`${name} max-[767px]:text-body-sm! min-[768px]:line-clamp-1`} title={titleWords(shown.title)}>{titleWords(shown.title)}</p>
      </ProductLink>
      <div className="col-span-2 min-[768px]:relative">
        <Meta product={shown} className="min-[768px]:[&_p:last-child]:line-clamp-1" />
        <Stars product={shown} className="-ms-2 bg-transparent! min-[768px]:absolute min-[768px]:-end-2 min-[768px]:-top-0.5 min-[768px]:ms-0" />
      </div>
      <ProductLink product={shown} className="col-span-2 my-2 block aspect-square w-full overflow-hidden min-[768px]:my-0 min-[768px]:max-h-[max(8.25rem,calc(100svh-29rem))]">
        <Photo product={shown} className={`${photo} scale-110 transition-transform duration-700 ease-out group-hover:scale-[1.15] motion-reduce:transition-none`} />
      </ProductLink>
      <div className="col-span-2 max-[767px]:mb-2 min-[768px]:[&_button]:min-h-8">
        <SizeRow bottles={bottles} look="words" onMore={() => setListOpen(true)} />
      </div>
      <PriceLine product={shown} className="col-span-2" />
      <OfferLine product={shown} className="col-span-2 min-[768px]:[&_p]:mt-0 min-[768px]:[&_span]:line-clamp-1" />
      <BagLine product={shown} className="col-span-2 max-[767px]:mt-2 min-[768px]:mt-0.5" />
      {listOpen ? <SizeList bottles={bottles} onClose={() => setListOpen(false)} /> : null}
    </li>
  );
}

/** 4. The bottle, its name, its price. */
export function QuietCard({ product }: CardProps) {
  const bottles = useBottles(product);
  const { shown } = bottles;
  const [listOpen, setListOpen] = useState(false);
  return (
    <li className={`${card} row-span-6 mb-10 grid-cols-[minmax(0,1fr)_auto] gap-x-2`}>
      <div className={`${tile} col-span-2 mb-3 aspect-square rounded-[4px] ${tall}`}>
        <ProductLink product={shown} className="block size-full">
          <Photo product={shown} className={`${photo} ${zoom}`} />
        </ProductLink>
        <PhotoTop product={shown} />
        {listOpen ? <SizeList bottles={bottles} onClose={() => setListOpen(false)} /> : null}
      </div>
      <ProductLink product={shown} className="col-span-2">
        <p className={name}>{titleWords(shown.title)}</p>
      </ProductLink>
      <Meta product={shown} className="col-span-2 mt-1" />
      <PriceLine product={shown} className="mt-1 content-center self-stretch font-medium!" />
      <div className="mt-1 self-center">
        <PlusOrCount product={shown} />
      </div>
      <OfferLine product={shown} className="col-span-2" />
      <div className="col-span-2">
        <SizeRow bottles={bottles} look="words" onMore={() => setListOpen(true)} />
      </div>
    </li>
  );
}

const MAX_PHOTOS = 5;

/** 5. The product's photos on the card: the mouse's place across the photo picks one; phones swipe. */
export function PhotoCard({ product }: CardProps) {
  const bottles = useBottles(product);
  const { shown } = bottles;
  const [listOpen, setListOpen] = useState(false);
  const label = titleWords(shown.title);
  return (
    <li className={`${card} row-span-7 mb-10 grid-cols-[minmax(0,1fr)]`}>
      <div className={`${tile} mb-3 aspect-square rounded-[4px] ${tall}`}>
        <Photos key={shown.id} product={shown} />
        <PhotoTop product={shown} />
        {listOpen ? <SizeList bottles={bottles} onClose={() => setListOpen(false)} /> : null}
      </div>
      <ProductLink product={shown}>
        <p className={name}>{label}</p>
      </ProductLink>
      <Meta product={shown} className="mt-1" />
      <PriceLine product={shown} className="mt-1" />
      <OfferLine product={shown} />
      <SizeRow bottles={bottles} look="words" onMore={() => setListOpen(true)} />
      <BagLine product={shown} className="mt-2" />
    </li>
  );
}

function Photos({ product, marks = "inset-x-0" }: CardProps & { marks?: string }) {
  const [failed, setFailed] = useState<string[]>([]);
  const [at, setAt] = useState(0);
  const scroller = useRef<HTMLDivElement | null>(null);
  const photos = [...new Set([product.imageUrl, ...(product.imageUrls ?? [])])]
    .filter((src): src is string => Boolean(src) && !failed.includes(src as string))
    .slice(0, MAX_PHOTOS);

  // In a right-to-left page the slides run the other way; the slide's own offset covers both.
  const go = (index: number) => {
    const box = scroller.current;
    const slide = box?.children[index] as HTMLElement | undefined;
    const first = box?.children[0] as HTMLElement | undefined;
    if (box && slide && first) box.scrollTo({ left: slide.offsetLeft - first.offsetLeft, behavior: "instant" });
  };

  return (
    <>
      <div
        ref={scroller}
        className="flex size-full snap-x snap-mandatory gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onScroll={(event) => {
          const box = event.currentTarget;
          setAt(Math.round(Math.abs(box.scrollLeft) / box.clientWidth));
        }}
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse" || photos.length < 2) return;
          const box = event.currentTarget.getBoundingClientRect();
          const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
          const across = (event.clientX - box.left) / box.width;
          const index = Math.min(photos.length - 1, Math.max(0, Math.floor((rtl ? 1 - across : across) * photos.length)));
          if (index !== at) go(index);
        }}
        onPointerLeave={(event) => event.pointerType === "mouse" && go(0)}
      >
        {photos.map((src, index) => (
          <LocaleLink
            key={src}
            className="block size-full shrink-0 snap-start"
            href={`/products/${product.slug}`}
            tabIndex={index ? -1 : undefined}
            aria-label={titleWords(product.title)}
          >
            <MediaImage
              className={photo}
              src={src}
              alt=""
              width={600}
              height={600}
              sizes="(max-width: 1023px) 50vw, 290px"
              onError={() => setFailed((list) => [...list, src])}
            />
          </LocaleLink>
        ))}
      </div>
      {photos.length > 1 ? (
        <div className={`pointer-events-none absolute bottom-0 z-[6] flex gap-1 ${marks}`} aria-hidden="true">
          {photos.map((src, index) => (
            <span key={src} className={`h-0.5 flex-1 ${index === at ? "bg-copper" : "bg-[var(--line)]"}`} />
          ))}
        </div>
      ) : null}
    </>
  );
}

/** 6. Photo and details side by side, two in a row: room for everything without a hover. */
export function WideCard({ product }: CardProps) {
  const bottles = useBottles(product);
  const { shown } = bottles;
  const [listOpen, setListOpen] = useState(false);
  return (
    <li className={`${card} row-span-5 mb-5 grid-cols-[2fr_3fr] overflow-hidden rounded-[4px] bg-white`}>
      <div className={`${tile} row-span-5 max-[767px]:[&_img]:object-bottom max-[767px]:[&_img]:pb-6`}>
        <ProductLink product={shown} className="absolute inset-0">
          <Photo product={shown} className={`${photo} ${zoom}`} />
        </ProductLink>
        <div className="pointer-events-none absolute inset-s-2.5 top-2.5 z-[5] max-[767px]:inset-s-1.5 max-[767px]:top-1.5">
          <Badges product={shown} />
        </div>
        <Stars product={shown} />
      </div>
      <div className="row-span-5 grid grid-cols-[minmax(0,1fr)_auto] grid-rows-subgrid gap-x-2 gap-y-0 p-5 max-[767px]:p-3.5">
        <div className="absolute inset-e-3 top-3.5 max-[767px]:inset-e-1.5 max-[767px]:top-2">
          <Heart product={shown} />
        </div>
        <ProductLink product={shown} className="col-span-2 pe-10">
          <p className={`${name} text-body-lg!`}>{titleWords(shown.title)}</p>
        </ProductLink>
        <div className="col-span-2 mt-1 min-h-10">
          <Meta product={shown} />
        </div>
        <div className="col-span-2 flex mt-1 min-h-11 items-center pb-1 [&>div]:w-full">
          <SizeRow bottles={bottles} look="cells" onMore={() => setListOpen(true)} />
        </div>
        <PriceLine product={shown} className="mt-2" />
        <div className="mt-1 self-start">
          <PlusOrCount product={shown} />
        </div>
        <OfferLine product={shown} className="col-span-2 min-h-6" />
      </div>
      {listOpen ? <SizeList bottles={bottles} onClose={() => setListOpen(false)} /> : null}
    </li>
  );
}

/** 7. The product's own scene photo leads. The plate is under it, never over it: many scenes have words on them. */
export function PlateCard({ product }: CardProps) {
  const bottles = useBottles(product);
  const { shown } = bottles;
  const [listOpen, setListOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  // The first photos are the bottle on white; the last one is the cleanest scene. None: the bottle on its tile.
  const scene = failed ? null : (product.imageUrls ?? []).slice(2).at(-1);
  // Hover, the other way round: the scene gives way to the plain bottle under it.
  const bottle = useMediaQuery(hoverScreen) && scene ? shown.imageUrl : null;
  return (
    <li className={`${card} row-span-7 mb-8 grid-cols-[minmax(0,1fr)]`}>
      <div className={`${tile} aspect-square rounded-t-[4px]`}>
        <ProductLink product={shown} className="block size-full">
          {scene ? (
            <MediaImage
              className={`size-full object-cover ${bottle ? "transition-opacity duration-500 [@media(hover:hover)]:min-[768px]:group-hover:opacity-0" : ""}`}
              src={scene}
              alt=""
              width={600}
              height={600}
              sizes="(max-width: 1023px) 50vw, 290px"
              onError={() => setFailed(true)}
            />
          ) : (
            <Photo product={shown} className={`${photo} ${zoom}`} />
          )}
          {bottle ? (
            <MediaImage
              className="absolute inset-0 -z-[1] size-full object-contain mix-blend-multiply"
              src={bottle}
              alt=""
              width={600}
              height={600}
              sizes="290px"
            />
          ) : null}
        </ProductLink>
        <PhotoTop product={shown} />
        {listOpen ? <SizeList bottles={bottles} onClose={() => setListOpen(false)} /> : null}
      </div>
      <div className="row-span-6 grid grid-cols-[minmax(0,1fr)_auto] grid-rows-subgrid gap-x-2 gap-y-0 rounded-b-[4px] bg-white p-3.5 pb-1 max-[767px]:p-2.5 max-[767px]:pb-1">
        <ProductLink product={shown} className="col-span-2">
          <p className={name}>{titleWords(shown.title)}</p>
        </ProductLink>
        <Meta product={shown} className="col-span-2 mt-1" />
        <PriceLine product={shown} className="col-span-2 mt-1" />
        <OfferLine product={shown} className="col-span-2" />
        <div className="col-span-2">
          <SizeRow bottles={bottles} look="words" onMore={() => setListOpen(true)} />
        </div>
        <BagLine product={shown} className="col-span-2 mt-1.5" />
      </div>
    </li>
  );
}

/** 8. The sizes run down the side of the photo, so the text under it stays short. */
export function SideSizesCard({ product }: CardProps) {
  const t = useShopCopy();
  const bottles = useBottles(product);
  const { shown } = bottles;
  const bag = useBag(shown);
  const label = titleWords(shown.title);
  return (
    <li className={`${card} row-span-6 mb-10 grid-cols-[minmax(0,1fr)]`}>
      <div className={`${tile} flex aspect-square rounded-[4px] max-[767px]:aspect-[3/4]`}>
        <ProductLink product={shown} className="block min-w-0 flex-1">
          <Photo product={shown} className={`${photo} ${zoom}`} />
        </ProductLink>
        {bottles.choices.length ? (
          <div
            className="flex w-16 shrink-0 flex-col justify-center overflow-y-auto pt-10 pe-1 [scrollbar-width:none] max-[767px]:w-14 [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label={t("pdp.otherBottles.title")}
          >
            {bottles.choices.map((choice) => (
              <button
                key={choice.key}
                type="button"
                className={`min-h-10 shrink-0 cursor-pointer border-0 border-s-2 border-solid border-[var(--line)] bg-transparent p-0 text-caption whitespace-nowrap text-[var(--ink-2)] hover:text-copper aria-pressed:border-copper aria-pressed:font-semibold aria-pressed:text-[var(--ink)] max-[767px]:min-h-8 ${focus}`}
                aria-pressed={choice.key === bottles.chosen}
                onClick={() => bottles.choose(choice.key)}
              >
                <bdi>{choice.label}</bdi>
              </button>
            ))}
          </div>
        ) : (
          <div className="grid w-16 shrink-0 place-items-center pt-10 max-[767px]:w-14">
            <OnlySize product={shown} />
          </div>
        )}
        <PhotoTop product={shown} />
      </div>
      <ProductLink product={shown} className="mt-3">
        <p className={name}>{label}</p>
      </ProductLink>
      <Meta product={shown} className="mt-1" />
      <PriceLine product={shown} className="mt-1" />
      <OfferLine product={shown} />
      <div className="mt-3 grid min-h-11">
        {waits(shown) ? (
          <div className="[&_button]:w-full! [&_button]:max-w-none! [&_button]:rounded-[4px]!">
            <NotifyMe product={shown} />
          </div>
        ) : bag.line ? (
          <Count
            label={label}
            value={bag.line.quantity}
            onLess={bag.less}
            onMore={bag.more}
            moreOff={bag.room.full}
            className="h-11 rounded-[4px] bg-[var(--ink)] text-white"
          />
        ) : (
          <button
            type="button"
            className="h-11 cursor-pointer rounded-[4px] border-0 bg-[var(--ink)] text-caption font-semibold text-white transition-colors hover:bg-copper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
            aria-label={`${t("addToBag")}: ${label}`}
            onClick={() => bag.add()}
          >
            {t("addToBag")}
          </button>
        )}
      </div>
    </li>
  );
}

/** 9. A small row: many products on one screen, best on phones, in search and in the bag. */
export function RowCard({ product }: CardProps) {
  const bottles = useBottles(product);
  const { shown } = bottles;
  const [listOpen, setListOpen] = useState(false);
  return (
    <li className={`${card} row-span-6 grid-cols-[6rem_minmax(0,1fr)_auto] gap-x-4 border-0 border-b border-solid border-[var(--line)] py-4 max-[767px]:gap-x-3`}>
      <ProductLink product={shown} className={`${tile} row-span-6 block aspect-square w-24 self-start rounded-[4px]`}>
        <Photo product={shown} className={`${photo} ${zoom}`} />
      </ProductLink>
      <div className="col-start-2 min-h-5 pb-1.5">
        <Badges product={shown} inline />
      </div>
      <div className="col-start-3 row-span-2 row-start-1 justify-self-end">
        <Heart product={shown} />
      </div>
      <ProductLink product={shown} className="col-start-2">
        <p className={name}>{titleWords(shown.title)}</p>
      </ProductLink>
      <div className="col-span-2 col-start-2 mt-0.5">
        <Meta product={shown} />
        <Stars product={shown} className="-ms-2 bg-transparent!" />
      </div>
      <PriceLine product={shown} className="col-start-2 mt-0.5 self-center" />
      <div className="self-center">
        <PlusOrCount product={shown} />
      </div>
      <OfferLine product={shown} className="col-span-2 col-start-2 min-h-5" />
      <div className="col-span-2 col-start-2">
        <SizeRow bottles={bottles} look="words" onMore={() => setListOpen(true)} />
      </div>
      {listOpen ? <SizeList bottles={bottles} onClose={() => setListOpen(false)} /> : null}
    </li>
  );
}

/**
 * 10. The notes lead, and little else speaks (owner, 2026-12-28: "too busy"): one badge, the stars beside
 * the type, and the size and the + on one last line. On a laptop the photo gives way, so the header,
 * the heading and the whole card fit one screen.
 */
export function NotesCard({ product }: CardProps) {
  const bottles = useBottles(product);
  const { shown } = bottles;
  const [listOpen, setListOpen] = useState(false);
  return (
    <li className={`${card} row-span-7 mb-10 grid-cols-[minmax(0,1fr)] rounded-[8px] border border-solid border-[var(--line)] bg-white p-3 pb-1.5 max-[767px]:p-2 max-[767px]:pb-1`}>
      <div className={`${tile} -mx-3 -mt-3 mb-3 aspect-square w-[calc(100%+1.5rem)] rounded-t-[7px] min-[768px]:max-h-[max(8.75rem,calc(100svh-28.125rem))] max-[767px]:-mx-2 max-[767px]:-mt-2 max-[767px]:mb-2.5 max-[767px]:w-[calc(100%+1rem)] ${tall}`}>
        <ProductLink product={shown} className="block size-full">
          <Photo product={shown} className={`${photo} ${zoom}`} />
        </ProductLink>
        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-[5] flex items-start justify-between gap-1 max-[767px]:inset-x-1.5 max-[767px]:top-1.5 [&_button]:pointer-events-auto">
          <Badges product={shown} onlyFirst />
          <Heart product={shown} />
        </div>
      </div>
      <div className="flex items-center justify-between gap-1">
        <Facts product={shown} className="min-w-0" />
        <Stars product={shown} className="shrink-0 px-0! bg-transparent!" short />
      </div>
      <ProductLink product={shown} className="mt-0.5">
        <p className={`${name} font-semibold min-[768px]:line-clamp-1`} title={titleWords(shown.title)}>{titleWords(shown.title)}</p>
      </ProductLink>
      <PriceLine product={shown} className="mt-0.5 font-normal! [&_*]:font-normal!" />
      <OfferLine product={shown} className="min-[768px]:[&_p]:mt-0.5 min-[768px]:[&_span]:line-clamp-1" />
      <div className="mt-3">
        <NotePictures product={shown} oneLine className="max-[767px]:hidden" />
        <NoteWords product={shown} className="min-[768px]:hidden" />
      </div>
      <SizeAndPlus bottles={bottles} listOpen={listOpen} onOpen={() => setListOpen(true)} className="mt-2" />
      {listOpen ? <SizeList bottles={bottles} onClose={() => setListOpen(false)} /> : null}
    </li>
  );
}

const LEVELS = [
  ["Top", "pdp.notes.level.Top"],
  ["Heart", "pdp.notes.level.Heart"],
  ["Base", "pdp.notes.level.Base"],
] as const;

/** 11. The whole scent on the card: its top, heart and base notes, one line each. */
export function PyramidCard({ product }: CardProps) {
  const t = useShopCopy();
  const bottles = useBottles(product);
  const { shown } = bottles;
  const [listOpen, setListOpen] = useState(false);
  return (
    <li className={`${card} row-span-8 mb-10 grid-cols-[minmax(0,1fr)]`}>
      <div className={`${tile} mb-3 aspect-square rounded-[4px] ${tall}`}>
        <ProductLink product={shown} className="block size-full">
          <Photo product={shown} className={`${photo} ${zoom}`} />
        </ProductLink>
        <PhotoTop product={shown} />
        {listOpen ? <SizeList bottles={bottles} onClose={() => setListOpen(false)} /> : null}
      </div>
      <ProductLink product={shown}>
        <p className={name}>{titleWords(shown.title)}</p>
      </ProductLink>
      <Facts product={shown} className="mt-1" />
      <PriceLine product={shown} className="mt-1" />
      <OfferLine product={shown} />
      <dl className="mt-2 mb-0">
        {LEVELS.map(([level, label]) =>
          shown.pyramid?.[level].length ? (
            <div key={level} className="flex gap-2 border-0 border-t border-solid border-[var(--line)] py-1.5 text-caption">
              <dt className="w-11 shrink-0 text-[var(--ink-2)]">{t(label)}</dt>
              <dd className="m-0 min-w-0 truncate text-[var(--ink)]" title={shown.pyramid[level].join(", ")}>
                <bdi>{shown.pyramid[level].join(", ")}</bdi>
              </dd>
            </div>
          ) : null,
        )}
      </dl>
      <SizeRow bottles={bottles} look="words" onMore={() => setListOpen(true)} />
      <BagLine product={shown} className="mt-1" />
    </li>
  );
}

/**
 * 12. Calm until the mouse is on it: the bottle moves up and gets smaller, and the notes, sizes and quantity
 * open in the room it leaves, so nothing is covered. Phones have no hover: all of it is always there.
 */
export function OpeningCard({ product }: CardProps) {
  const bottles = useBottles(product);
  const { shown } = bottles;
  const [listOpen, setListOpen] = useState(false);
  return (
    <li className={`${card} row-span-5 mb-10 grid-cols-[minmax(0,1fr)]`}>
      <div className={`${tile} mb-3 rounded-[8px] bg-none! [@media(hover:hover)]:min-[768px]:aspect-[5/7]`}>
        <ProductLink
          product={shown}
          className="block aspect-square w-full origin-top max-[767px]:mt-12 transition-transform duration-500 ease-out motion-reduce:transition-none [@media(hover:hover)]:min-[768px]:translate-y-[18%] [@media(hover:hover)]:min-[768px]:group-focus-within:translate-y-0 [@media(hover:hover)]:min-[768px]:group-focus-within:scale-[0.7] [@media(hover:hover)]:min-[768px]:group-hover:translate-y-0 [@media(hover:hover)]:min-[768px]:group-hover:scale-[0.7]"
        >
          <Photo product={shown} />
        </ProductLink>
        <PhotoTop
          product={shown}
          stars="absolute inset-s-2.5 bottom-2 transition-opacity max-[767px]:static max-[767px]:ms-1 [@media(hover:none)]:static [@media(hover:none)]:ms-1 [@media(hover:hover)]:min-[768px]:group-focus-within:opacity-0 [@media(hover:hover)]:min-[768px]:group-hover:opacity-0"
        />
        <div className="grid gap-1.5 p-3 pt-1 text-center transition-opacity duration-300 max-[767px]:p-2 [@media(hover:hover)]:min-[768px]:absolute [@media(hover:hover)]:min-[768px]:inset-x-0 [@media(hover:hover)]:min-[768px]:bottom-0 [@media(hover:hover)]:min-[768px]:opacity-0 [@media(hover:hover)]:min-[768px]:group-focus-within:opacity-100 [@media(hover:hover)]:min-[768px]:group-hover:opacity-100">
          <NoteWords product={shown} className="max-[767px]:min-h-9" />
          <div className="flex min-h-11 items-center justify-center [&>div]:w-full">
            <SizeRow bottles={bottles} look="cells" tight onMore={() => setListOpen(true)} />
          </div>
          {waits(shown) ? <NotifyMe product={shown} /> : <CountAndAdd key={shown.id} product={shown} />}
        </div>
        {listOpen ? <SizeList bottles={bottles} onClose={() => setListOpen(false)} /> : null}
      </div>
      <Facts product={shown} />
      <ProductLink product={shown} className="mt-0.5">
        <p className={name}>{titleWords(shown.title)}</p>
      </ProductLink>
      <PriceLine product={shown} className="mt-1" />
      <OfferLine product={shown} />
    </li>
  );
}

/**
 * The sizes of card 13: a small panel at the card's foot, only as tall as its rows, so the bottle stays in
 * view above it. A press outside it, the cross or Escape closes it.
 */
function SizePanel({ bottles, onClose }: { bottles: Bottles; onClose: (refocus: boolean) => void }) {
  const t = useShopCopy();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const outside = (event: PointerEvent) => !panel.current?.contains(event.target as Node) && close.current(false);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  return (
    <div
      ref={panel}
      className="absolute inset-x-0 bottom-0 z-[8] flex max-h-[80%] flex-col rounded-t-[16px] bg-[var(--cream-2)] px-2 pt-1.5 pb-2 text-start shadow-[0_-8px_24px_rgba(0,0,0,0.1)] transition-[translate,opacity] duration-300 ease-out motion-reduce:transition-none starting:translate-y-6 starting:opacity-0 max-[767px]:px-1.5"
      role="group"
      aria-label={t("pdp.otherBottles.title")}
      onKeyDown={(event) => event.key === "Escape" && onClose(true)}
    >
      <div className="flex items-center justify-between ps-3 text-caption text-[var(--ink-2)] max-[767px]:ps-2.5 ">
        {t("product.size")}
        <button type="button" autoFocus className={`grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-[var(--ink)] hover:text-copper ${focus}`} aria-label={t("stockAlert.close")} onClick={() => onClose(true)}>
          <X size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="min-h-0 overflow-y-auto">
        {bottles.choices.map((choice) => (
          <button
            key={choice.key}
            type="button"
            className={`flex min-h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-[8px] border-0 bg-transparent px-3 py-0 text-label text-[var(--ink)] hover:text-copper aria-pressed:bg-white aria-pressed:font-medium aria-pressed:text-[var(--ink)] max-[767px]:min-h-10 max-[767px]:px-2.5 max-[767px]:text-caption max-[374px]:px-2 max-[374px]:tracking-tight ${focus}`}
            aria-pressed={choice.key === bottles.chosen}
            onClick={() => {
              bottles.choose(choice.key);
              onClose(true);
            }}
          >
            <bdi>{choice.label}</bdi>
            <span className="[&_*]:font-medium! [&_[data-markdown]]:contents [&_[data-promo-price-pair]]:contents [&_s]:hidden">
              <WholePrice product={choice.product} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * 13. Without noise (owner, 2026-12-28, after Ajmal's phone card): one panel with the bottle, its type,
 * who it is for and its size, the name, the price and its offer, with one small label at most. The
 * stars stand on the photo, across from the + (owner). Its three main notes are small pictures with their
 * names, one line each; a phone has no room for whole names, so pictures alone. A scent with several bottles has "75ML ▾" in its
 * type line: a press opens every size with its price over the card, and the card becomes the one chosen. The + is always there on touch
 * screens, on hover with a mouse.
 */
export function CalmCard({ product: main }: CardProps) {
  const t = useShopCopy();
  const bottles = useBottles(main);
  const product = bottles.shown;
  const [listOpen, setListOpen] = useState(false);
  const sizeButton = useRef<HTMLButtonElement>(null);
  const size = bottles.choices.length > 1 ? bottles.choices.find((choice) => choice.key === bottles.chosen)?.label : null;
  const inBag = Boolean(useBag(product).line);
  const soldOut = waits(product);
  return (
    <li className={`${card} ${tile} row-span-6 mb-6 grid-cols-[minmax(0,1fr)] rounded-[8px] pb-4 text-center max-[767px]:mb-3 max-[767px]:pb-3`}>
      <div className="relative mb-5 aspect-[8/7] w-full max-[767px]:aspect-square min-[768px]:max-h-[max(11rem,calc(100svh-26.5rem))]">
        <ProductLink product={product} className="block size-full px-3 pt-6 pb-4 max-[767px]:px-2 max-[767px]:pt-5 max-[767px]:pb-4">
          <Photo product={product} className={`${photo} ${zoom} ${soldOut ? "opacity-60" : ""}`} />
        </ProductLink>
        <div className="absolute inset-e-1.5 top-1.5 z-[5] max-[767px]:inset-e-0.5 max-[767px]:top-0.5 [&_button]:border-0! [&_button]:bg-transparent! [&_button]:text-[var(--ink-2)]! [&_button]:shadow-none! [&_button:hover]:text-copper! [&_button[aria-pressed=true]]:text-copper!">
          <WishlistHeartButton productId={product.id} productName={product.title} />
        </div>
        {product.merchBadge && !soldOut ? (
          <div className={`${cardTags} max-[767px]:top-2.5 max-[767px]:inset-s-2.5`}>
            <span>{t(PRODUCT_BADGE_LABEL[product.merchBadge])}</span>
          </div>
        ) : null}
        <div
          className={`absolute inset-e-2.5 bottom-0 z-[5] ${listOpen ? "invisible" : ""} transition-opacity duration-300 motion-reduce:transition-none max-[767px]:inset-e-1.5 [&>div>button]:border! [&>div>button]:border-solid! [&>div>button]:border-[var(--line)]! [&>div>button]:bg-white! [&>div>button]:text-copper! [&>div>button:hover]:bg-copper! [&>div>button:hover]:text-white! max-[767px]:[&>div>button]:border-copper! max-[767px]:[&>div>button]:bg-copper! max-[767px]:[&>div>button]:text-white! ${inBag ? "" : "[@media(hover:hover)]:min-[768px]:opacity-0 group-hover:opacity-100 focus-within:opacity-100"}`}
        >
          <PlusOrCount product={product} />
        </div>
        {/* On a phone the letters stand closer, so the count fits beside the bottle. */}
        <Stars product={product} className={`absolute inset-s-2.5 bottom-0 h-10 bg-transparent! p-0! max-[767px]:inset-s-1.5 max-[767px]:gap-0.5 max-[767px]:tracking-tighter ${listOpen ? "invisible" : ""}`} />
      </div>
      <Facts product={product} withSize className="px-2 max-[767px]:px-0.5 max-[767px]:tracking-tight max-[374px]:px-0 max-[374px]:tracking-tighter" sizeButton={size ? (
        // The word is small; the area to press reaches past it (`before`).
        <button
          ref={sizeButton}
          type="button"
          className={`relative inline-flex cursor-pointer items-center gap-0.5 border-0 bg-transparent p-0 [font:inherit] font-medium! tracking-[inherit] whitespace-nowrap text-[var(--ink)] before:absolute before:-inset-x-2 before:-top-4 before:-bottom-2 hover:text-copper max-[374px]:gap-0 max-[374px]:font-normal! ${focus}`}
          aria-expanded={listOpen}
          aria-label={`${t("pdp.otherBottles.title")}: ${size}`}
          onClick={() => setListOpen(true)}
        >
          <bdi>{size}</bdi>
          <ChevronDown size={12} className="shrink-0 text-copper max-[374px]:size-2.5" aria-hidden="true" />
        </button>
      ) : null} />
      <ProductLink product={product} className="mt-2.5 px-3 max-[767px]:mt-2 max-[767px]:px-2">
        <p className={`${name} font-medium max-[767px]:text-body-sm!`}>{titleWords(product.title)}</p>
      </ProductLink>
      <ul className="m-0 mt-2 grid list-none grid-cols-3 gap-x-1 px-4 py-0 max-[767px]:grid-cols-[repeat(3,auto)] max-[767px]:justify-center max-[767px]:gap-x-2 max-[767px]:px-1">
        {product.notes?.slice(0, 3).map((note, i) => (
          <li key={note} className="flex min-w-0 flex-col items-center" title={note}>
            <NotePicture note={product.noteKeys?.[i] ?? note} size="size-10 max-[767px]:size-11" />
            <bdi className={`${cardOfferPlain} mt-1! block! truncate text-[var(--ink-2)]! max-[767px]:sr-only`}>{note}</bdi>
          </li>
        ))}
      </ul>
      <div className="mt-2.5 px-2 max-[767px]:px-0.5">
        {soldOut ? (
          <p className="m-0 text-label text-[var(--ink-2)] capitalize max-[767px]:text-caption">{t("cart.unavailable.OUT_OF_STOCK")}</p>
        ) : (
          <PriceLine product={product} className={`justify-center text-body-sm! font-medium! text-copper! max-[767px]:text-label! [&_s]:text-label! max-[767px]:[&_s]:text-caption! [&_*]:font-medium! [&_s]:font-normal! [&_s_*]:font-normal! ${product.noPriceBefore ? "[&_s]:hidden" : ""}`} />
        )}
      </div>
      <OfferLine product={product} className="flex justify-center px-2 [&_p]:mt-2" />
      {listOpen ? (
        <SizePanel
          bottles={bottles}
          onClose={(refocus) => {
            setListOpen(false);
            if (refocus) sizeButton.current?.focus();
          }}
        />
      ) : null}
    </li>
  );
}
