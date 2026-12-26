"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { itemPrice } from "../utils/itemPrice";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { AddIcon } from "@/components/ui/AddIcon";
import { usePromotionQuickAdd } from "../hooks/usePromotionQuickAdd";
import {
  cartRecPrice,
  cartRecs,
  cartRecsSwiper,
  cartRecsTitle,
  roundAdd,
} from "@/styles/cartChrome";
import { SizedImage } from "@/components/ui/SizedImage";
import { tileGround, photoCorner } from "@/styles/productCard";

export function PromotionQuickAdd({
  surface = "cart",
  holdPosition = false,
}: {
  surface?: string;
  /** Keep the rail where it is on screen while a pick adds a bag line above it. */
  holdPosition?: boolean;
}) {
  // Picks, add, analytics and the drawer scroll hold: shared with every brand.
  const t = useShopCopy();
  const { show, heading, headingVisible, addLabel, products, busy, add, rootRef, trackClick } = usePromotionQuickAdd({ surface, holdPosition });
  const currency = useMarketCurrency();
  if (!show) return null;

  const inDrawer = surface === "drawer";
  return (
    <div className={inDrawer ? cartRecs : "p-0"} ref={rootRef}>
      <h3
        className={
          !headingVisible
            ? "sr-only"
            : inDrawer
              ? cartRecsTitle
              : "mt-0 mb-3 text-caption font-semibold tracking-[0.04em] text-[var(--ink,#241f1b)] capitalize"
        }
      >
        {heading}
      </h3>
      <div
        className={
          inDrawer
            ? cartRecsSwiper
            : // Runs to the card's own edges (its padding, `surfaceCardPad`), so a card is not cut short of them.
              "-mx-4 flex gap-3 overflow-x-auto scroll-px-4 px-4 max-[767px]:-mx-2 max-[767px]:scroll-px-2 max-[767px]:px-2 [scrollbar-width:none] snap-x snap-mandatory [&::-webkit-scrollbar]:hidden"
        }
        role="list"
      >
        {products.map((product) => (
          <article
            className={`relative flex h-[92px] shrink-0 snap-start items-center gap-3 overflow-hidden ${photoCorner} border border-[rgb(28_25_23/0.1)] bg-white px-3 ${inDrawer ? "w-[calc(100%-2.75rem)]" : "w-[300px]"}`}
            key={product.sku}
            role="listitem"
          >
            <span className={`${tileGround} grid size-16 shrink-0 place-items-center overflow-hidden ${photoCorner} bg-[#f3ebe0]`}>
              {product.image ? (
                <SizedImage
                  width={64}
                  className="size-full object-contain"
                  src={product.image}
                  alt=""
                />
              ) : null}
            </span>
            <div className="flex min-w-0 flex-1 flex-col justify-center pe-11">
              {product.slug ? (
                // The whole card opens the product (UAE-G869); the add button sits above this layer.
                <LocaleLink
                  className="after:absolute after:inset-0 after:content-['']"
                  href={`/products/${product.slug}`}
                  onClick={trackClick}
                >
                  <p className="m-0 line-clamp-2 text-caption leading-[1.3] font-medium text-[var(--ink,#1a1512)]">
                    {titleWords(product.title)}
                  </p>
                </LocaleLink>
              ) : (
                <p className="m-0 line-clamp-2 text-caption leading-[1.3] font-medium text-[var(--ink,#1a1512)]">
                  {titleWords(product.title)}
                </p>
              )}
              {itemPrice(product, currency) ? (
                <p className={cartRecPrice}>{itemPrice(product, currency)}</p>
              ) : null}
            </div>
            <button
              type="button"
              className={`${roundAdd} absolute! top-1/2 inset-e-3 z-[1] -translate-y-1/2`}
              disabled={busy === product.sku}
              aria-busy={busy === product.sku || undefined}
              aria-label={addLabel ? `${addLabel} ${product.title}` : t("promo.addToBagNamed", { name: product.title })}
              onClick={() => add(product)}
            >
              <AddIcon busy={busy === product.sku} />
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
