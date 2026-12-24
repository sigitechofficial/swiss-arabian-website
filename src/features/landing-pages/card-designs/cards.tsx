"use client";

import { useRef, useState, type ReactNode } from "react";
import { Bell, Check, Minus, Plus, Star, X } from "lucide-react";
import { MediaImage } from "@/components/ui/MediaImage";
import { useAddToCart } from "@/features/cart";
import { setQuantityOptimistic } from "@/features/cart/api/optimisticCart";
import { useBagLineRoom } from "@/features/cart/hooks/useBagLineRoom";
import { isRemoteLine, useTakeOneFromBag } from "@/features/cart/hooks/useRemoveBagLine";
import { cartLineForProduct, lineFullNote } from "@/features/cart/utils/lineLimit";
import { ProductCardTags } from "@/features/catalog/components/ProductCardTags";
import { ShopperPrice } from "@/features/catalog/components/ShopperPrice";
import { StockAlertButton } from "@/features/catalog/components/pdp/StockAlertButton";
import type { CatalogProduct } from "@/features/catalog/constants/catalogProducts";
import { useCardBottles } from "@/features/catalog/hooks/useCardBottles";
import { scentLabels } from "@/features/home/components/landing/CardScent";
import { OfferLineMark } from "@/features/promotions/components/OfferLineMark";
import { useProductDisplayPrice } from "@/features/promotions/hooks/useProductDisplayPrice";
import { WishlistHeartButton } from "@/features/wishlist/components/WishlistHeartButton";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { titleWords } from "@/lib/i18n/wordCase";
import { useCartStore } from "@/stores/useCartStore";

/** `rating`: not sent with product lists yet (pretend here). `offer`: the shop's own offer line. */
export type CardExtras = { rating?: { average: number; count: number } | null; offer?: string | null; offerPercent?: number | null };
type CardProps = { product: CatalogProduct & CardExtras };
type Choice = { key: string; label: string; product: CatalogProduct };
type Bottles = { choices: Choice[]; chosen: string; shown: CatalogProduct; choose: (key: string) => void };

const tile = "relative isolate overflow-hidden bg-white bg-[image:var(--tile-product,none)]";
const photo = "size-full object-contain mix-blend-multiply";
const zoom = "transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none";
const name = "m-0 line-clamp-2 font-[family-name:var(--font-display)] text-body leading-[1.3] text-[var(--ink)] max-[767px]:text-label";
const focus = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-copper";

const waits = (p: CatalogProduct) => p.price == null || p.isSellable === false || p.inStock === false;

/** "EDP 75ML", "12ML" → "75ML", "12ML" when the volumes alone tell them apart: more fit in one row. */
function volumesOnly(labels: string[]): string[] {
  const volumes = labels.map((label) => label.match(/\d+(?:\.\d+)?\s*ml/i)?.[0].replace(/\s+/g, "") ?? null);
  return volumes.every(Boolean) && new Set(volumes).size === labels.length ? (volumes as string[]) : labels;
}

const PRETEND_SIZES = [
  { label: "12ML", price: 60 },
  { label: "25ML", price: 95 },
  { label: "50ML", price: 230 },
  { label: "75ML", price: 310 },
  { label: "100ML", price: 390 },
];

function useBottles(product: CatalogProduct): Bottles {
  const linked = useCardBottles(product);
  const [pretend, setPretend] = useState("50ML");
  if (product.slug === "vanilla-01") {
    const choices = PRETEND_SIZES.map(({ label, price }) => ({ key: label, label, product: { ...product, price } }));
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
 * Every tag has ONE place, so none sits on the bottle or on another tag:
 * - on the photo's top corner: one status only (sold out, else "Only 3 left", else New / Best Seller);
 * - beside the price: "-25%";
 * - under the price: the offer or bundle, one line, cut with … when long;
 * - by the name: the stars and the scent.
 */
function PriceLine({ product, className = "" }: CardProps & { className?: string }) {
  const t = useShopCopy();
  const percent = usePercent(product);
  return (
    <p className={`m-0 flex min-w-0 flex-wrap items-baseline gap-x-2 text-label font-semibold text-[var(--ink)] max-[767px]:gap-x-1.5 max-[767px]:text-caption [&_[data-markdown]]:contents [&_[data-promo-price-pair]]:contents ${className}`}>
      <ShopperPrice product={product} unavailable={t("cart.unavailable.UNAVAILABLE")} showPercent={false} />
      {percent > 0 ? (
        <bdi dir="ltr" className="text-caption font-semibold text-copper">{`-${percent}%`}</bdi>
      ) : null}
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
        <p className="mt-0.5 mb-0 flex max-w-full items-center gap-1 text-caption text-copper [&>svg]:size-[0.95em] [&>svg]:shrink-0" title={offer}>
          <OfferLineMark />
          <span dir="auto" className="truncate">{offer}</span>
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

/** "★ 4.7 (27) · Oud": the stars, then the scent, on one line. */
function Meta({ product, className = "" }: CardProps & { className?: string }) {
  const scent = scentLabels(product.fragranceFamilyCodes)[0];
  return (
    <p className={`m-0 flex max-w-full items-center gap-1.5 overflow-hidden text-caption whitespace-nowrap text-[var(--ink-2)] ${className}`}>
      {product.rating ? (
        <span className="inline-flex items-center gap-1">
          <Star size={12} className="fill-copper text-copper" aria-hidden="true" />
          <bdi dir="ltr">{`${product.rating.average} (${product.rating.count})`}</bdi>
        </span>
      ) : null}
      {product.rating && scent ? <span aria-hidden="true">·</span> : null}
      {scent ? <bdi className="truncate">{scent}</bdi> : null}
    </p>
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

/** A plain heart: no circle, no frame. */
function Heart({ product }: CardProps) {
  return (
    <div className="[&_button]:border-0! [&_button]:bg-transparent! [&_button]:text-[var(--ink-2)]! [&_button]:shadow-none! [&_button:hover]:text-copper! [&_button[aria-pressed=true]]:text-copper!">
      <WishlistHeartButton productId={product.id} productName={product.title} />
    </div>
  );
}

/** The one status on the photo, the most useful first. Quiet words, no filled block. */
function Badge({ product }: CardProps) {
  const t = useShopCopy();
  const words = "block text-caption font-medium";
  if (waits(product)) return <span className={`${words} text-[var(--ink-2)]`}>{t("cart.unavailable.OUT_OF_STOCK")}</span>;
  if (product.fewLeft) return <span className={`${words} font-semibold! text-copper`}>{t("pdp.fewLeft", { count: product.fewLeft })}</span>;
  return (
    <div className="[&_p]:static! [&_span]:bg-transparent! [&_span]:p-0! [&_span]:font-medium! [&_span]:tracking-normal! [&_span]:text-copper!">
      <ProductCardTags badge={product.merchBadge} />
    </div>
  );
}

function PhotoTop({ product }: CardProps) {
  return (
    <>
      <div className="pointer-events-none absolute inset-x-3 top-2 z-[5] flex min-h-8 items-center justify-between gap-2 max-[767px]:inset-x-2 [&_button]:pointer-events-auto">
        <div className="transition-opacity duration-300 [@media(hover:hover)]:min-[768px]:group-hover:opacity-0">
          <Badge product={product} />
        </div>
        <Heart product={product} />
      </div>
    </>
  );
}

/**
 * The sizes, always ONE row however many there are: as many cells as fit (4, on phones 3); with more,
 * the last cell is "+3", which opens the full list over the photo. The chosen size is always in view.
 */
/** The volume of a product with one size ("100ML"), or null. */
const onlySize = (p: CatalogProduct) => p.formatLabel?.match(/\d+(?:\.\d+)?\s*(?:ML|G)\b/i)?.[0] ?? null;

/** One size: said in the same place as the choices, so no card has a hole there. */
function OnlySize({ product }: CardProps) {
  const size = onlySize(product);
  return size ? <bdi className="grid min-h-9 items-center text-caption text-[var(--ink-2)]">{size}</bdi> : null;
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
      <div className="mb-1 flex items-center justify-between text-caption font-semibold text-[var(--ink)]">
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
        className="h-10 w-full rounded-full bg-[var(--ink)] text-white"
      />
    );
  }
  return (
    <button
      type="button"
      className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-solid border-[var(--ink)] bg-transparent p-0 text-[var(--ink)] transition-colors hover:border-copper hover:bg-copper hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
      aria-label={`${t("addToBag")}: ${label}`}
      onClick={() => bag.add()}
    >
      <Plus size={16} aria-hidden="true" />
    </button>
  );
}

/**
 * 2. Built like Ajmal's card: one rounded panel, the bottle rising out of its top, everything centred,
 * and on hover one quiet line gives its place to the controls, so nothing jumps or covers the bottle.
 * Ours: the sizes with prices and the quantity. Phones have no hover: the controls are always there.
 */
export function RisingBottleCard({ product }: CardProps) {
  const bottles = useBottles(product);
  const { shown } = bottles;
  const t = useShopCopy();
  const [listOpen, setListOpen] = useState(false);
  const canBuy = !waits(shown);
  return (
    // The panel is a ground that starts lower than the photo, so the photo keeps its full height in its row.
    // No `isolate` or z-index around the photo: its white is multiplied onto the panel AND the page above it.
    <li className={`${card} row-span-8 mb-8`}>
      <div className="absolute inset-0 mt-[24%] rounded-[12px] bg-white bg-[image:var(--tile-product,none)] transition-shadow duration-300 group-hover:shadow-[0_14px_34px_rgba(60,40,25,0.12)]" />
      <div className="relative row-span-8 grid grid-cols-[minmax(0,1fr)] grid-rows-subgrid justify-items-center gap-y-0 px-4 pb-4 text-center max-[767px]:px-2.5 max-[767px]:pb-2.5">
        <ProductLink product={shown} className="mb-1 block aspect-square w-full max-w-[17rem]">
          <Photo
            product={shown}
            className={`${photo} transition-transform duration-500 ease-out group-hover:-translate-y-1.5 motion-reduce:transition-none`}
          />
        </ProductLink>
        <div className="absolute inset-e-2 top-0 z-[5] mt-[calc(24%+0.5rem)]">
          <Heart product={shown} />
        </div>
        <div>
          <Badge product={shown} />
        </div>
        <ProductLink product={shown}>
          <p className={`${name} text-body-lg! max-[767px]:text-body-sm!`}>{titleWords(shown.title)}</p>
        </ProductLink>
        <Meta product={shown} className="mt-1 justify-center" />
        <PriceLine product={shown} className="mt-1 justify-center" />
        <OfferLine product={shown} />
        <div className="mt-2 flex min-h-11 w-full items-center justify-center [&>div]:w-full">
          <SizeRow bottles={bottles} look="cells" tight onMore={() => setListOpen(true)} />
        </div>
        <div className="mt-2 grid w-full items-center">
          {canBuy ? (
            <p className="pointer-events-none col-start-1 row-start-1 m-0 text-caption font-semibold text-copper transition-opacity duration-200 group-focus-within:opacity-0 group-hover:opacity-0 max-[767px]:hidden [@media(hover:none)]:hidden" aria-hidden="true">
              {t("addToBag")}
            </p>
          ) : null}
          {canBuy ? (
            <div className="col-start-1 row-start-1 opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100 max-[767px]:opacity-100 [@media(hover:none)]:opacity-100">
              <CountAndAdd key={shown.id} product={shown} />
            </div>
          ) : (
            <NotifyMe product={shown} />
          )}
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

/** The last line of a narrow card: "Add to bag +", which becomes "- 1 +" in the same place and height. */
function BagLine({ product, className = "" }: CardProps & { className?: string }) {
  const t = useShopCopy();
  const bag = useBag(product);
  const label = titleWords(product.title);
  return (
    <div className={`grid min-h-[2.8125rem] items-center border-0 border-t border-solid border-[var(--line)] ${className}`}>
      {waits(product) ? (
        <NotifyMe product={product} />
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
    <li className={`${card} ${tile} row-span-8 mb-8 grid-cols-[minmax(0,1fr)_auto] rounded-[2px] p-4 pb-1 max-[767px]:p-3 max-[767px]:pb-1`}>
      <div className="min-h-6">
        <Badge product={shown} />
      </div>
      <div className="row-span-2 -me-2 -mt-1.5">
        <Heart product={shown} />
      </div>
      <ProductLink product={shown} className="col-start-1">
        <p className={`${name} text-body-lg! max-[767px]:text-body-sm!`}>{titleWords(shown.title)}</p>
      </ProductLink>
      <div className="col-span-2">
        <Meta product={shown} />
      </div>
      <ProductLink product={shown} className="col-span-2 my-2 block aspect-square overflow-hidden">
        <Photo product={shown} className={`${photo} scale-110 transition-transform duration-700 ease-out group-hover:scale-[1.15] motion-reduce:transition-none`} />
      </ProductLink>
      <div className="col-span-2 mb-2">
        <SizeRow bottles={bottles} look="words" onMore={() => setListOpen(true)} />
      </div>
      <PriceLine product={shown} className="col-span-2" />
      <OfferLine product={shown} className="col-span-2" />
      <BagLine product={shown} className="col-span-2 mt-2" />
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
      <div className={`${tile} col-span-2 mb-3 aspect-square rounded-[4px] max-[767px]:aspect-[4/5]`}>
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
      <div className={`${tile} mb-3 aspect-square rounded-[4px] max-[767px]:aspect-[4/5]`}>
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

function Photos({ product }: CardProps) {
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
        className="flex size-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
        <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-[6] flex gap-1" aria-hidden="true">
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
    <li className={`${card} row-span-6 mb-5 grid-cols-[2fr_3fr] overflow-hidden rounded-[4px] bg-white`}>
      <div className={`${tile} row-span-6`}>
        <ProductLink product={shown} className="absolute inset-0">
          <Photo product={shown} className={`${photo} ${zoom}`} />
        </ProductLink>
      </div>
      <div className="row-span-6 grid grid-cols-[minmax(0,1fr)_auto] grid-rows-subgrid gap-x-2 gap-y-0 p-5 max-[767px]:p-3.5">
        <div className="col-span-2 min-h-6">
          <Badge product={shown} />
        </div>
        <div className="absolute inset-e-3 top-3.5 max-[767px]:inset-e-1.5 max-[767px]:top-2">
          <Heart product={shown} />
        </div>
        <ProductLink product={shown} className="col-span-2 pe-9">
          <p className={`${name} text-body-lg!`}>{titleWords(shown.title)}</p>
        </ProductLink>
        <div className="col-span-2 mt-1 min-h-10">
          <Meta product={shown} />
        </div>
        <div className="col-span-2 flex min-h-11 items-center pb-1 [&>div]:w-full">
          <SizeRow bottles={bottles} look="cells" onMore={() => setListOpen(true)} />
        </div>
        <PriceLine product={shown} className="mt-2" />
        <div className="row-span-2 mt-1 self-start">
          <PlusOrCount product={shown} />
        </div>
        <OfferLine product={shown} className="col-start-1 min-h-6" />
      </div>
      {listOpen ? <SizeList bottles={bottles} onClose={() => setListOpen(false)} /> : null}
    </li>
  );
}

/** 7. The product's own scene photo fills the card; a cream plate overlaps its foot. */
export function PlateCard({ product }: CardProps) {
  const bottles = useBottles(product);
  const { shown } = bottles;
  const [listOpen, setListOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  // The first photo is the bottle on white; the later ones are scenes. None: the bottle on its tile.
  const scene = failed ? null : (product.imageUrls ?? []).find((src, i) => i >= 2 && src !== product.imageUrl);
  // Hover, the other way round: the scene gives way to the plain bottle under it.
  const bottle = useMediaQuery(hoverScreen) && scene ? shown.imageUrl : null;
  return (
    <li className={`${card} row-span-8 mb-8 grid-cols-[minmax(0,1fr)]`}>
      <div className={`${tile} aspect-square rounded-[4px]`}>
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
        <div className="absolute inset-e-2 top-2 z-[5] rounded-full bg-white/85">
          <Heart product={shown} />
        </div>
        {listOpen ? <SizeList bottles={bottles} onClose={() => setListOpen(false)} /> : null}
      </div>
      <div className="relative z-[6] row-span-7 mx-3 -mt-8 grid grid-cols-[minmax(0,1fr)_auto] grid-rows-subgrid gap-x-2 gap-y-0 rounded-[2px] bg-[var(--cream)] p-3.5 pb-1 shadow-[0_8px_24px_rgba(42,28,16,0.10)] max-[767px]:mx-1.5 max-[767px]:-mt-6 max-[767px]:p-2.5 max-[767px]:pb-1">
        <div className="col-span-2">
          <Badge product={shown} />
        </div>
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
      <div className={`${tile} flex aspect-square rounded-[4px] max-[767px]:aspect-[4/5]`}>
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
      <div className="mt-3 grid min-h-11 items-center">
        {waits(shown) ? (
          <NotifyMe product={shown} />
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
      <div className="col-span-2 col-start-2 min-h-5">
        <Badge product={shown} />
      </div>
      <ProductLink product={shown} className="col-span-2 col-start-2">
        <p className={name}>{titleWords(shown.title)}</p>
      </ProductLink>
      <Meta product={shown} className="col-span-2 col-start-2 mt-0.5" />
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
