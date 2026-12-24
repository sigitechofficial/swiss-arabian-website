"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { itemPrice } from "../utils/itemPrice";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { Plus } from "lucide-react";
import { railHeading, useEmptyBagRecovery } from "../hooks/useEmptyBagRecovery";
import {
  cartRecPrice,
  cartRecs,
  cartRecsSwiper,
  cartRecsTitle,
  emptyBagAdd,
  emptyBagCard,
  emptyBagMedia,
  emptyBagCardFit,
  emptyBagName,
  emptyBagPh,
} from "@/styles/cartChrome";
import { SizedImage } from "@/components/ui/SizedImage";

export function EmptyBagRecovery({
  surface = "empty-cart",
  fit = false,
}: {
  surface?: string;
  /** Bag drawer: size cards so two fit across instead of clipping the second. */
  fit?: boolean;
}) {
  const t = useShopCopy();
  // Suggestions, add and analytics: shared with every brand.
  const { groups, addLabel, busy, add, trackClick } = useEmptyBagRecovery(surface);
  const currency = useMarketCurrency();
  if (groups.length === 0) return null;
  return (
    <>
      {groups.map((group) => (
        <div className={cartRecs} key={group.id || group.heading}>
          <h3 className={cartRecsTitle}>{railHeading(group.heading)}</h3>
          <div className={cartRecsSwiper} role="list">
            {group.products.map((product) => (
              <article
                className={
                  fit ? `${emptyBagCard} ${emptyBagCardFit}` : emptyBagCard
                }
                key={`${group.id}-${product.sku}`}
                role="listitem"
              >
                {product.image ? (
                  <span className={emptyBagMedia}>
                    <SizedImage width={92} src={product.image} alt="" />
                  </span>
                ) : (
                  <span className={emptyBagPh} aria-hidden="true" />
                )}
                <div className="flex min-w-0 flex-col pe-10">
                  {product.slug ? (
                    // The whole card opens the product (UAE-G869: a 16px name was the only target);
                    // the add button comes later and sits above this layer.
                    <LocaleLink
                      href={`/products/${product.slug}`}
                      onClick={() => trackClick(group)}
                      className="after:absolute after:inset-0 after:content-['']"
                    >
                      <p className={emptyBagName}>{titleWords(product.title)}</p>
                    </LocaleLink>
                  ) : (
                    <p className={emptyBagName}>{titleWords(product.title)}</p>
                  )}
                  {itemPrice(product, currency) ? (
                    <p className={cartRecPrice}>{itemPrice(product, currency)}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  className={emptyBagAdd}
                  disabled={busy === product.sku}
                  aria-label={addLabel ? `${addLabel} ${product.title}` : t("promo.addToBagNamed", { name: product.title })}
                  onClick={() => add(group, product)}
                >
                  <Plus size={14} strokeWidth={1.6} />
                </button>
              </article>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
