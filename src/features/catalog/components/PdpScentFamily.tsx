"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { titleWords } from "@/lib/i18n/wordCase";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useQuery } from "@tanstack/react-query";
import {
  catalogKeys,
  fetchCollectionProducts,
  fetchProducts,
  fetchScentGroup,
} from "../api/catalog.service";
import type { CatalogProduct } from "../constants/catalogProducts";
import { collectionHeadingName } from "../utils/collectionHeadingName";
import { orderScentFamily } from "../utils/scentFamilyOrder";
import { toCatalogProduct } from "../utils/toCatalogProduct";
import { MediaImage } from "@/components/ui/MediaImage";
import { tileGround, photoCorner } from "@/styles/productCard";
import { headerBottom, siteHeader } from "./catalog/useStickyUnderHeader";
import { ShopperPrice } from "./ShopperPrice";

/** One request, best sellers first; a collection with more ends with "See all". */
const REQUEST_LIMIT = 48;
/** A scent type is far wider than a collection: a few, then "See all". */
const FAMILY_TILES = 12;
const PREVIEW_WIDTH = 192;
/** Rows shown before "Show more" (tablets and laptops; phones swipe). */
const ROWS = 2;

/**
 * Phones: one row to swipe, out to the screen's edges, 3.8 tiles in view on any phone: the cut one
 * shows there is more (owner, 2026-12-25).
 */
const phoneRow =
  "max-[767px]:-mx-[var(--chrome-edge,1rem)] max-[767px]:flex max-[767px]:w-auto max-[767px]:snap-x max-[767px]:snap-proximity max-[767px]:scroll-px-[var(--chrome-edge,1rem)] max-[767px]:overflow-x-auto max-[767px]:px-[var(--chrome-edge,1rem)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

type Preview = { id: string; left: number; below: boolean };

/**
 * Whether the preview opens below the tiles: above while its whole height fits between the header
 * and the tiles, else below, else where there is more room. An open one keeps its side while it
 * fits, so it does not jump from tile to tile.
 */
export function opensBelow(room: { above: number; below: number }, height: number, below = false): boolean {
  if (below ? room.below >= height : room.above >= height) return below;
  if (below ? room.above >= height : room.below >= height) return !below;
  return room.below > room.above;
}

/**
 * Other scents of the product's own collection (Shaghaf, Harmony…), or of its scent type when it
 * has none: small photos, two rows, then "Show more" (Swiss team, 2026-12-24: all scents, smaller, no names). With a
 * mouse or the keyboard a tile opens a preview with its name, price and "View"; touch screens have
 * no hover, so there each tile keeps its name.
 * Phones: one row to swipe with every scent in it, names on two lines at most (owner, 2026-12-25).
 * Order: `orderScentFamily` (new launches, best sellers, then minis and sets).
 * A suggestion, not a choice of this product: the same fragrance in other bottles and sizes is the
 * "Bottles and sizes" row (PdpOtherBottles, UAE-G168), so this row leaves out the product and its
 * own bottles and marks nothing as selected (UAE-G201).
 */
export function PdpScentFamily({
  current,
  collection = null,
  familyCode,
  zoneCode,
}: {
  current: CatalogProduct;
  /**
   * The product's own collection (`rangeCollection`), never the one the shopper came from: "Best
   * sellers" or a sale is not a family of scents. Its name is the heading ("More from Shaghaf").
   */
  collection?: { slug: string; name: string } | null;
  /** A code the backend's fragranceFamily filter knows (the product's own, from the API). */
  familyCode: string | null;
  zoneCode: string;
}) {
  const t = useShopCopy();
  const collectionSlug = collection?.slug ?? null;
  const previewId = useId();
  const box = useRef<HTMLDivElement>(null);
  const [missingPhotos, setMissingPhotos] = useState<ReadonlySet<string>>(new Set());
  const [preview, setPreview] = useState<Preview | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const openId = preview?.id;
  // Placed before it is painted, and again while the page scrolls: never behind the header. Gone
  // with its tiles once they are out of sight.
  useLayoutEffect(() => {
    if (!openId) return undefined;
    const place = () => {
      const tiles = box.current?.getBoundingClientRect();
      const height = card.current?.offsetHeight;
      if (!tiles || !height) return;
      const header = siteHeader();
      const top = header ? headerBottom(header) : 0;
      const gone = tiles.bottom <= top || tiles.top >= window.innerHeight;
      setPreview((now) => {
        if (!now || gone) return null;
        const below = opensBelow({ above: tiles.top - top, below: window.innerHeight - tiles.bottom }, height, now.below);
        return below === now.below ? now : { ...now, below };
      });
    };
    place();
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    // The header slides on for a moment after the scroll has stopped.
    const slid = siteHeader();
    slid?.addEventListener("transitionend", place);
    return () => {
      slid?.removeEventListener("transitionend", place);
      window.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
    };
  }, [openId]);
  // How many tiles fit in a row, as the browser laid them out (0: not known, so all are shown).
  const [columns, setColumns] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const list = useRef<HTMLUListElement | null>(null);
  const attachList = useCallback((element: HTMLUListElement | null) => {
    list.current = element;
    if (!element) return undefined;
    const measure = () => {
      const tracks = getComputedStyle(element).gridTemplateColumns;
      setColumns(tracks && tracks !== "none" ? tracks.split(" ").length : 0);
    };
    measure();
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    watch?.observe(element);
    return () => {
      watch?.disconnect();
      list.current = null;
    };
  }, []);
  // "Show more" goes away when pressed: the keyboard goes on from the first tile it brought in.
  const firstNew = useRef<number | null>(null);
  const movingFocus = useRef(false);
  useEffect(() => {
    if (!expanded || firstNew.current === null) return;
    // Moving there is not asking for its preview: on a phone it would cover the page after a tap.
    movingFocus.current = true;
    list.current?.querySelectorAll<HTMLElement>("a")[firstNew.current]?.focus({ preventScroll: true });
    movingFocus.current = false;
    firstNew.current = null;
  }, [expanded]);
  const query = useQuery({
    queryKey: ["pdp-scent-family", zoneCode, collectionSlug ?? "", familyCode ?? ""],
    queryFn: async () => {
      if (collectionSlug) {
        const result = await fetchCollectionProducts(collectionSlug, zoneCode, {
          page: 1,
          limit: REQUEST_LIMIT,
          sort: "bestselling",
          onlySellable: true,
        });
        return { ...result, seeAll: result.pagination.total > result.products.length };
      }
      const result = await fetchProducts(zoneCode, {
        fragranceFamily: familyCode ?? undefined,
        page: 1,
        // More than are shown: a new launch is found wherever its sales put it.
        limit: REQUEST_LIMIT,
        sort: "bestselling",
        onlySellable: true,
      });
      return { ...result, seeAll: false };
    },
    enabled: Boolean(zoneCode && (collectionSlug || familyCode)),
    retry: false,
  });

  // The same query as the "Bottles and sizes" row (shared cache): its bottles are this scent.
  const bottles = useQuery({
    queryKey: catalogKeys.scentGroup(current.id, zoneCode),
    queryFn: () => fetchScentGroup(current.id, zoneCode),
    enabled: Boolean(current.id && zoneCode),
    retry: false,
    staleTime: 60_000,
  });

  // This scent and its bottles are not "more scents" (UAE-G859). A product with no photo (or one
  // that does not load) is left out, never a blank tile.
  const seen = new Set<string>([
    current.id,
    ...(bottles.data ?? []).map((bottle) => bottle.id),
  ]);
  const others = (query.data?.products ?? [])
    .map((product) => toCatalogProduct(product))
    .filter((product) => {
      if (!product.slug || !product.imageUrl || missingPhotos.has(product.id) || seen.has(product.id))
        return false;
      seen.add(product.id);
      return true;
    });
  const ordered = orderScentFamily(others);
  const items = collectionSlug ? ordered : ordered.slice(0, FAMILY_TILES);
  const seeAllHref = collectionSlug
    ? query.data?.seeAll
      ? `/collections/${collectionSlug}`
      : null
    : others.length > items.length && familyCode
      ? `/products?fragranceFamily=${encodeURIComponent(familyCode)}`
      : null;

  if (items.length < 1) return null;
  // Products that share a name (the EDP and the perfume oil of one scent) are told apart by
  // their bottle type and size (C88: two tiles both read "SHAGHAF OUD TONKA").
  const titleKey = (product: CatalogProduct) =>
    product.title.trim().toLowerCase();
  const sharedTitles = new Set(
    items
      .map(titleKey)
      .filter((key, index, keys) => keys.indexOf(key) !== index),
  );

  const room = columns * ROWS;
  const folded = !expanded && room > 0 && items.length > room;
  // The last place of the second row is "Show more".
  const shown = folded ? items.slice(0, room - 1) : items;
  const open = preview ? shown.find((product) => product.id === preview.id) : undefined;

  /**
   * Above all the tiles (or below them, `opensBelow`), so it hides none of them; centred on this one, kept inside the row's own
   * width. Measured, so it is right in either direction.
   */
  const show = (tile: HTMLElement, id: string) => {
    const row = box.current?.getBoundingClientRect();
    if (!row) return;
    const at = tile.getBoundingClientRect();
    const middle = at.left - row.left + at.width / 2 - PREVIEW_WIDTH / 2;
    const left = Math.max(0, Math.min(middle, row.width - PREVIEW_WIDTH));
    setPreview((now) => ({ id, left, below: now?.below ?? false }));
  };

  return (
    <section className="m-0 min-w-0" aria-labelledby="pdp-scents-heading">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="m-0 text-body font-medium" id="pdp-scents-heading">
          {collection ? t("pdp.related.moreFrom", { collection: collectionHeadingName(collection.name) }) : t("pdp.sameFamily")}
        </h2>
        {seeAllHref ? (
          <LocaleLink className="shrink-0 text-body-sm text-copper underline-offset-4 hover:underline" href={seeAllHref}>
            {t("search.seeAll")}
          </LocaleLink>
        ) : null}
      </div>
      <div
        className="relative min-w-0"
        ref={box}
        onPointerLeave={() => setPreview(null)}
        onBlur={() => setPreview(null)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setPreview(null);
        }}
      >
        <ul
          className={`m-0 grid w-full min-w-0 list-none items-start gap-2 p-0 max-[767px]:gap-1 min-[768px]:grid-cols-[repeat(auto-fill,minmax(4rem,1fr))] ${phoneRow}`}
          ref={attachList}
        >
          {shown.map((product) => {
            const name = titleWords(product.title);
            const format = sharedTitles.has(titleKey(product)) ? product.formatLabel : null;
            return (
              <li className="min-w-0 max-[767px]:w-[calc((100%+var(--chrome-edge,1rem)-0.75rem)/3.8)] max-[767px]:shrink-0 max-[767px]:snap-start" key={product.id}>
                {/* Pressed at once on tap (QA-35: no sign of life until the next page arrived); the
                    top progress bar then runs until it does. */}
                <LocaleLink
                  className="group/scent grid min-w-0 grid-cols-1 gap-1 text-caption leading-snug text-inherit no-underline transition-opacity duration-150 active:opacity-60 motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-copper"
                  href={`/products/${product.slug}`}
                  aria-label={format ? `${name}, ${format}` : name}
                  aria-describedby={open?.id === product.id ? previewId : undefined}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") show(event.currentTarget, product.id);
                  }}
                  onFocus={(event) => {
                    // A tap or click focuses the tile too: only the keyboard asks for the preview.
                    if (!movingFocus.current && event.currentTarget.matches(":focus-visible")) show(event.currentTarget, product.id);
                  }}
                >
                  <span
                    className={`${tileGround} block aspect-square w-full overflow-hidden ${photoCorner} bg-white shadow-[0_1px_2px_rgba(36,31,27,0.05)] transition-shadow group-hover/scent:shadow-[0_6px_18px_rgba(36,31,27,0.12)] group-active/scent:shadow-[0_6px_18px_rgba(36,31,27,0.12)]`}
                  >
                    <MediaImage
                      className="size-full object-contain"
                      src={product.imageUrl!}
                      alt=""
                      width={160}
                      height={160}
                      onError={() => setMissingPhotos((ids) => new Set(ids).add(product.id))}
                    />
                  </span>
                  <span className="hidden hyphens-auto wrap-break-word max-[767px]:line-clamp-2 min-[768px]:[@media(hover:none)]:block">{name}</span>
                  {format ? (
                    <span className="hidden text-[var(--ink-2)] min-[768px]:[@media(hover:none)]:block">
                      {format}
                    </span>
                  ) : null}
                </LocaleLink>
              </li>
            );
          })}
          {folded ? (
            <li className="min-w-0">
              <button
                type="button"
                className={`grid aspect-square w-full cursor-pointer place-items-center ${photoCorner} bg-white p-1 text-center text-caption leading-tight font-medium text-copper shadow-[0_1px_2px_rgba(36,31,27,0.05)] transition-shadow hover:shadow-[0_6px_18px_rgba(36,31,27,0.12)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-copper`}
                aria-expanded={false}
                onPointerEnter={() => setPreview(null)}
                onClick={() => {
                  firstNew.current = shown.length;
                  setExpanded(true);
                }}
              >
                {t("seoText.showMore")}
              </button>
            </li>
          ) : null}
        </ul>
        {open && preview ? (
          // The gap to the tiles is padding, so the mouse can cross it to "View".
          <div
            ref={card}
            className={`absolute z-20 ${preview.below ? "top-full pt-2" : "bottom-full pb-2"}`}
            style={{ left: preview.left, width: PREVIEW_WIDTH }}
          >
            {/* The tile itself is the link for the keyboard and screen readers. */}
            <LocaleLink
              className={`grid gap-1.5 ${photoCorner} bg-white p-3 text-body-sm text-[var(--ink)] no-underline shadow-[0_2px_6px_rgba(36,31,27,0.06),0_18px_40px_rgba(36,31,27,0.14)]`}
              href={`/products/${open.slug}`}
              id={previewId}
              data-testid="scent-preview"
              aria-hidden
              tabIndex={-1}
            >
              <span className={`${tileGround} block h-28 w-full overflow-hidden ${photoCorner} bg-white`}>
                <MediaImage className="size-full object-contain" src={open.imageUrl!} alt="" width={400} height={400} />
              </span>
              <span className="font-medium leading-snug">{titleWords(open.title)}</span>
              {open.formatLabel ? (
                <span className="text-caption text-[var(--ink-2)]">
                  <bdi dir="ltr">{open.formatLabel}</bdi>
                </span>
              ) : null}
              <span className="text-caption font-medium">
                <ShopperPrice product={open} />
              </span>
              <span className="font-medium text-copper underline underline-offset-4">{t("promotions.companions.view")}</span>
            </LocaleLink>
          </div>
        ) : null}
      </div>
    </section>
  );
}
