"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { itemPrice } from "../utils/itemPrice";

import { useState } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { AddIcon } from "@/components/ui/AddIcon";
import { useApiQuery } from "@/lib/api/queryHooks";
import { addCartItem } from "@/features/cart/api/cart.service";
import { useCartStore } from "@/stores/useCartStore";
import { useUiStore } from "@/stores/useUiStore";
import { fetchOutOfStock } from "../api/promotions.service";
import { trackPromotion } from "../utils/promotionAnalytics";
import { pdpOos, pdpOosMessage } from "@/styles/pdpChrome";
import {
  cartRec,
  cartRecMedia,
  cartRecAdd,
  cartRecCopy,
  cartRecName,
  cartRecPh,
  cartRecPrice,
  cartRecs,
  cartRecsSwiper,
  cartRecsTitle,
} from "@/styles/cartChrome";
import { SizedImage } from "@/components/ui/SizedImage";

export function OutOfStockAlternatives({ productId }: { productId: string }) {
  const t = useShopCopy();
  const zoneCode = useUiStore((state) => state.catalogContext?.zoneCode) ?? "";
  const currency = useMarketCurrency();
  const cartId = useCartStore((state) => state.cartId);
  const setCartFromApi = useCartStore((state) => state.setCartFromApi);
  const setCartOpen = useUiStore((state) => state.setCartOpen);
  const [busy, setBusy] = useState<string | null>(null);
  const query = useApiQuery(
    ["promotions", "out-of-stock", zoneCode, productId],
    () => fetchOutOfStock(productId),
    { staleTime: 30_000, enabled: Boolean(productId) },
  );
  const state = query.data;
  if (!state?.outOfStock) return null;

  return (
    <div className={pdpOos}>
      {state.message ? <p className={pdpOosMessage}>{state.message}</p> : null}
      {state.heading && state.products.length > 0 ? (
        <div className={cartRecs}>
          <h3 className={cartRecsTitle}>{state.heading}</h3>
          <div className={cartRecsSwiper} role="list">
            {state.products.map((product) => (
              <article className={cartRec} key={product.sku} role="listitem">
                {product.image ? (
                  <span className={cartRecMedia}>
                    <SizedImage width={92} src={product.image} alt="" />
                  </span>
                ) : (
                  <span className={cartRecPh} aria-hidden="true" />
                )}
                <div className={cartRecCopy}>
                  {product.slug ? (
                    <LocaleLink
                      href={`/products/${product.slug}`}
                      onClick={() =>
                        trackPromotion("promotion_recommendation_clicked", {
                          campaignCode: state.campaignCode,
                          market: zoneCode,
                          surface: "out-of-stock",
                        })
                      }
                    >
                      <p className={cartRecName}>{titleWords(product.title)}</p>
                    </LocaleLink>
                  ) : (
                    <p className={cartRecName}>{titleWords(product.title)}</p>
                  )}
                  {itemPrice(product, currency) ? (
                    <p className={cartRecPrice}>{itemPrice(product, currency)}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  className={cartRecAdd}
                  disabled={busy === product.sku}
                  aria-busy={busy === product.sku || undefined}
                  aria-label={state.addLabel ? `${state.addLabel} ${product.title}` : t("promo.addToBagNamed", { name: product.title })}
                  onClick={() => {
                    if (busy) return;
                    setBusy(product.sku);
                    void addCartItem({ sku: product.sku, quantity: 1, cartId })
                      .then((cart) => {
                        setCartFromApi(cart);
                        setCartOpen(true);
                        trackPromotion("promotion_recommendation_added", {
                          campaignCode: state.campaignCode,
                          market: zoneCode,
                          surface: "out-of-stock",
                        });
                      })
                      .finally(() => setBusy(null));
                  }}
                >
                  <AddIcon busy={busy === product.sku} />
                </button>
              </article>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
