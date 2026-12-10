"use client";

import Image from "next/image";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useEffect, useRef, useState } from "react";
import { useAddCatalogProduct } from "@/features/cart/hooks/useAddCatalogProduct";
import { useAddToCart } from "@/features/cart/hooks/useAddToCart";
import { formatMoney } from "@/lib/format/money";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { productPrice } from "@/features/catalog/utils/productPrice";
import { isProductUuid } from "@/features/wishlist/utils/productId";
import { WishlistHeartButton } from "@/features/wishlist/components/WishlistHeartButton";
import type { HomeProductBadge } from "@/features/home/types/home";

/** Landing + catalog card model */
export type ProductCardModel = {
  id: string;
  name: string;
  family: string;
  price: number | null;
  image: string | null;
  images?: string[];
  slug: string;
  badge?: HomeProductBadge;
  /** The price's currency; missing or null when not known (the card then shows no price). */
  currency?: string | null;
  variantId?: string;
  sku?: string;
};

type ProductCardProps = {
  product: ProductCardModel;
  addDisabled?: boolean;
  density?: "default" | "compact";
};

/** Delay before the first image switch on hover (ms). */
const HOVER_DELAY_MS = 900;
/** Interval between subsequent image switches (ms). */
const CYCLE_INTERVAL_MS = 2000;

export function ProductCard({
  product,
  addDisabled = false,
  density = "default",
}: ProductCardProps) {
  const { addToCart } = useAddToCart();
  const addCatalogProduct = useAddCatalogProduct();
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const [active, setActive] = useState(0);
  const [adding, setAdding] = useState(false);
  const t = useShopCopy();
  const money = productPrice(product);
  const canAdd = !addDisabled && money != null && money.amount >= 0;
  const href = `/products/${product.slug}`;
  const compact = density === "compact";

  const gallery =
    product.images?.length ?
      product.images
    : product.image ?
      [product.image]
    : [];
  const hasGallery = gallery.length > 1;
  const safeIndex = Math.min(active, Math.max(0, gallery.length - 1));
  const showImage = Boolean(gallery[safeIndex]) && !failed[safeIndex];

  // Timer refs — mutated imperatively, no re-render needed.
  const delayRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cycleRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function clearTimers() {
    if (delayRef.current !== null) {
      clearTimeout(delayRef.current);
      delayRef.current = null;
    }
    if (cycleRef.current !== null) {
      clearInterval(cycleRef.current);
      cycleRef.current = null;
    }
  }

  function handleMouseEnter() {
    if (!hasGallery) return;
    clearTimers();
    delayRef.current = setTimeout(() => {
      setActive(1);
      cycleRef.current = setInterval(() => {
        setActive((prev) => (prev + 1) % gallery.length);
      }, CYCLE_INTERVAL_MS);
    }, HOVER_DELAY_MS);
  }

  function handleMouseLeave() {
    clearTimers();
    setActive(0);
  }

  // Reset gallery state when the product changes. Done during render (React's
  // "adjust state when a prop changes" pattern) rather than in an effect, which
  // would cascade an extra render pass for every card in the grid.
  const galleryKey = `${product.id}|${product.image ?? ""}|${product.images?.join("|") ?? ""}`;
  const [seenKey, setSeenKey] = useState(galleryKey);
  if (seenKey !== galleryKey) {
    setSeenKey(galleryKey);
    setFailed({});
    setActive(0);
  }

  // Stop any in-flight hover cycle when the product swaps out.
  useEffect(() => {
    clearTimers();
  }, [galleryKey]);

  // Cleanup on unmount.
  useEffect(() => () => clearTimers(), []);

  const badge =
    product.badge === "new" ? (
      <span
        className={`absolute z-[1] bg-gold font-bold uppercase tracking-[0.12em] text-paper ${
          compact
            ? "inset-s-2 top-2 px-1.5 py-0.5 text-caption"
            : "inset-s-3 top-3 px-[11px] py-[6px] text-caption"
        }`}
      >
        New
      </span>
    ) : product.badge === "trending" ? (
      <span
        className={`absolute z-[1] bg-terra font-bold uppercase tracking-[0.12em] text-paper ${
          compact
            ? "inset-s-2 top-2 px-1.5 py-0.5 text-caption"
            : "inset-s-3 top-3 px-[11px] py-[6px] text-caption"
        }`}
      >
        ↗ Trending
      </span>
    ) : null;

  return (
    <article
      className="group relative flex flex-col overflow-hidden"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {isProductUuid(product.id) ? (
        <div
          className={`absolute z-[2] ${compact ? "inset-e-1.5 top-1.5" : "inset-e-3 top-3"}`}
        >
          <WishlistHeartButton productId={product.id} productName={product.name} size="card" />
        </div>
      ) : null}
      <LocaleLink href={href} className="flex flex-1 cursor-pointer flex-col">
        <div
          className={`relative flex aspect-square items-center justify-center overflow-hidden ${
            compact ? "p-1.5" : "p-3"
          }`}
        >
          {badge}
          {showImage ? (
            <div className="relative h-full w-full">
              {gallery.map((src, index) => {
                if (failed[index]) return null;
                const isActive = index === safeIndex;
                return (
                  <Image
                    key={`${product.id}-${src}-${index}`}
                    src={src}
                    alt={isActive ? product.name : ""}
                    fill
                    aria-hidden={!isActive}
                    className={`object-contain transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${
                      isActive ? "opacity-100" : "opacity-0"
                    }`}
                    sizes={
                      compact
                        ? "(max-width: 480px) 40vw, 160px"
                        : "(max-width: 768px) 50vw, 287px"
                    }
                    onError={() =>
                      setFailed((prev) => ({ ...prev, [index]: true }))
                    }
                  />
                );
              })}
            </div>
          ) : (
            <div
              className="flex h-full w-full items-center justify-center text-center"
              aria-hidden
            >
              <span className="max-w-[8rem] text-caption font-semibold uppercase tracking-[0.14em] text-sa-muted">
                Image coming soon
              </span>
            </div>
          )}
        </div>

        <div
          className={`flex flex-1 flex-col ${compact ? "px-0.5 pt-2" : "px-1 pt-3"}`}
        >
          <p
            className={`truncate font-semibold uppercase text-sa-muted ${
              compact
                ? "text-caption tracking-[0.12em]"
                : "text-caption tracking-[0.14em]"
            }`}
            aria-hidden={product.family ? undefined : true}
          >
            {/* An empty line keeps its height, so names line up across a row. */}
            {product.family || "\u00a0"}
          </p>
          <h3
            className={`font-sans text-sa-primary transition-opacity hover:opacity-80 ${
              compact
                ? "mt-0.5 line-clamp-2 text-label font-semibold leading-snug tracking-[-0.01em]"
                : "mt-1 line-clamp-2 min-h-[2.6em] text-title font-medium leading-snug tracking-[-0.01em]"
            }`}
          >
            {product.name}
          </h3>
          <p
            className={`font-sans font-bold tabular-nums ${
              compact ? "mt-1 text-label" : "mt-2 text-base"
            } ${money == null ? "text-sa-muted" : "text-sa-primary"}`}
          >
            {money == null
              ? t("cart.unavailable.UNAVAILABLE")
              : formatMoney(money.amount, money.currency)}
          </p>
        </div>
      </LocaleLink>

      <div className={compact ? "pt-2" : "px-1 pb-1 pt-3"}>
        <button
          type="button"
          disabled={!canAdd || adding}
          onClick={() => {
            if (!canAdd || money == null || adding) return;
            const imageUrl = gallery[safeIndex] ?? product.image ?? undefined;
            if (product.variantId || product.sku) {
              void addToCart({
                sku: product.sku,
                variantId: product.variantId ?? product.id,
                slug: product.slug,
                title: product.name,
                imageUrl,
                price: money.amount,
                currency: money.currency,
                quantity: 1,
              });
              return;
            }
            setAdding(true);
            void addCatalogProduct({
              slug: product.slug,
              title: product.name,
              imageUrl,
              price: money.amount,
              family: product.family,
            }).finally(() => setAdding(false));
          }}
          className={`flex w-full cursor-pointer items-center justify-center bg-terra font-semibold uppercase text-white transition-colors hover:bg-[#a25e48] disabled:cursor-not-allowed disabled:bg-sa-border disabled:text-sa-muted ${
            compact
              ? "h-8 text-caption tracking-[0.08em]"
              : "h-[42px] text-caption tracking-[0.1em]"
          }`}
        >
          {adding ? "Adding…" : "Add"}
        </button>
      </div>
    </article>
  );
}
