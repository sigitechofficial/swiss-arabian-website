"use client";

import { useEffect, useRef, useState } from "react";
import { setPinnedBottomBarHeight } from "@/lib/layout/bottomBar";
import { formatMoney } from "@/lib/format/money";
import { useProductDisplayPrices } from "@/features/promotions/hooks/useProductDisplayPrice";
import { titleWords } from "@/lib/i18n/wordCase";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { ProductSummary } from "@/features/catalog/types/product";
import { CatalogProductCard } from "@/features/catalog/components/catalog/CatalogProductCard";
import { BusyLabel } from "@/components/ui/BusyContent";
import { checkoutCta, checkoutLink, checkoutNote } from "@/styles/checkoutChrome";
import { cardAddButton, cardAddLabelLong, cardAddLabelShort } from "@/styles/productCard";
import { orderNotice, orderNoticeTone } from "@/styles/accountChrome";
import { productGrid } from "@/styles/shopChrome";
import type { OrderResponse } from "../types/checkout";
import { useOrderAddOn } from "../hooks/useOrderAddOn";
import { paysOffline } from "../hooks/useOrderConfirmation";

const PLUS = "M10 4v12M4 10h12";
const TICK = "M4.5 10.5l3.5 3.5 7.5-8";

/**
 * Thank-you page offer (UAE-G1467), Swiss Arabian: a panel under the order's hero with the time the offer stays open
 * and the offered products as the shop's own product cards (photo, badges, type, for whom, size, stars, price), whose
 * "Add to bag" is "Add to order" here. A tap asks to confirm in a bar under the cards; confirming places a linked
 * order with the same details and payment method (it ships with this order, no delivery fee) and opens its payment,
 * or for cash on delivery its own order page.
 */
export function OrderAddOnOffer({
  order,
  paymentText,
  enabled,
}: {
  order: OrderResponse;
  /** How this order is paid, as the page says it ("Visa ending 4242", "Cash on delivery"). */
  paymentText: string;
  enabled: boolean;
}) {
  const t = useShopCopy();
  const { sectionRef, ...offer } = useOrderAddOn(order, { enabled });
  // Several can be chosen; they go in one linked order with one payment.
  const [chosenIds, setChosenIds] = useState<string[]>([]);
  if (!offer.open) return null;
  const cod = paysOffline(order.selectedPaymentMethod);
  const chosen = offer.products.filter((product) => chosenIds.includes(product.id));
  const toggle = (id: string) => {
    offer.dismissFailure();
    setChosenIds((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  };

  return (
    <section
      ref={sectionRef}
      className="border-t border-[var(--line)] pt-6 min-[1024px]:border-t-0 min-[1024px]:border-s min-[1024px]:ps-8 min-[1024px]:pt-0"
      aria-labelledby="order-add-on"
      data-testid="order-add-on"
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2
            id="order-add-on"
            className="m-0 font-[family-name:var(--font-display)] text-body-lg font-medium text-ink"
          >
            {t("checkout.addOn.title")}
          </h2>
          <p className="m-0 mt-1 text-caption text-ink/70">{t("checkout.addOn.intro", { method: paymentText })}</p>
        </div>
        {offer.minutesLeft != null ? (
          <span className="shrink-0 rounded-full border border-copper/40 bg-white px-2.5 py-0.5 text-caption whitespace-nowrap text-copper">
            {t("checkout.addOn.minutesLeft", { count: offer.minutesLeft })}
          </span>
        ) : null}
      </div>

      {offer.failure ? (
        <p className={`${orderNotice} ${orderNoticeTone.error} mb-4`} role="alert">
          {offer.failure === "closed"
            ? t("checkout.addOn.closed")
            : offer.failure === "failed"
              ? t("checkout.addOn.failed")
              : offer.failure.message}
        </p>
      ) : null}

      {/* The shop's product cards in the shop's own grid (the cards take their rows from it). */}
      <ul className={`${productGrid} grid-cols-[repeat(2,minmax(0,200px))]!`} role="list">
        {offer.products.map((product) => (
          <CatalogProductCard
            key={product.id}
            product={product}
            reserveScent={false}
            addControl={
              <AddToOrderButton
                product={product}
                chosen={chosenIds.includes(product.id)}
                disabled={offer.adding}
                onClick={() => toggle(product.id)}
              />
            }
          />
        ))}
      </ul>

      {chosen.length ? (
        <ConfirmBar
          chosen={chosen}
          cod={cod}
          adding={offer.adding}
          onClear={() => setChosenIds([])}
          onConfirm={() => void offer.add(chosen)}
        />
      ) : null}
    </section>
  );
}

/**
 * Once something is chosen: what is added, its total, and one confirm for all of it. It sticks to the foot of the
 * screen while the offer is in view, so the confirm shows without scrolling (owner, 2026-12-29).
 */
function ConfirmBar({
  chosen,
  cod,
  adding,
  onClear,
  onConfirm,
}: {
  chosen: ProductSummary[];
  cod: boolean;
  adding: boolean;
  onClear: () => void;
  onConfirm: () => void;
}) {
  const t = useShopCopy();
  const prices = useProductDisplayPrices(chosen);
  // While it is stuck to the foot of the screen, the floating assistant button moves above it (lib/layout/bottomBar).
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const update = () => {
      const rect = bar.current?.getBoundingClientRect();
      const stuck = Boolean(rect && rect.top < window.innerHeight && rect.bottom >= window.innerHeight - 24);
      setPinnedBottomBarHeight(stuck && rect ? Math.ceil(window.innerHeight - rect.top) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      setPinnedBottomBarHeight(0);
    };
  }, []);
  const currency = prices.find((price) => price?.currency)?.currency ?? chosen[0]?.currency ?? null;
  const total = prices.every((price) => price && !price.pending)
    ? prices.reduce((sum, price) => sum + (price?.now ?? 0), 0)
    : null;
  return (
    <div
      ref={bar}
      className="sticky bottom-4 z-10 mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[8px] border border-copper/30 bg-white p-4 shadow-[0_12px_32px_-12px_rgba(42,28,16,0.28)]"
      role="group"
      aria-labelledby="order-add-on-confirm"
    >
      <div className="min-w-0 flex-1 basis-[220px]">
        <p id="order-add-on-confirm" className="m-0 text-label font-medium text-ink">
          {chosen.length === 1
            ? t("checkout.addOn.confirmTitle", { name: titleWords(chosen[0].title) })
            : t("checkout.addOn.confirmTitleMany", { count: chosen.length })}
        </p>
        <p className={`${checkoutNote} m-0 mt-0.5`}>
          {total != null && currency ? (
            <>
              <bdi dir="ltr" className="font-medium text-copper">{formatMoney(total, currency)}</bdi>
              {" · "}
            </>
          ) : null}
          {cod ? t("checkout.addOn.confirmCodHint") : t("checkout.addOn.confirmPayHint")}
        </p>
      </div>
      <div className="flex items-center gap-4">
        <button type="button" className={checkoutLink} disabled={adding} onClick={onClear}>
          {t("checkout.addOn.cancel")}
        </button>
        <button type="button" className={`${checkoutCta} min-h-9! w-auto! px-5`} disabled={adding} onClick={onConfirm}>
          <BusyLabel busy={adding} status={t("checkout.addOn.adding")}>
            <span className="text-caption tracking-[0.03em]">
              {cod ? t("checkout.addOn.confirmCod") : t("checkout.addOn.confirmPay")}
            </span>
          </BusyLabel>
        </button>
      </div>
    </div>
  );
}

/** The card's own add button, in the place and look of "Add to bag": "Add to order" (phones: "Add"). */
function AddToOrderButton({
  product,
  chosen,
  disabled,
  onClick,
}: {
  product: ProductSummary;
  /** Chosen: the button stays shown, in copper, with a tick; a second tap takes it out. */
  chosen: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  const t = useShopCopy();
  return (
    <button
      type="button"
      className={chosen ? `${cardAddButton} pointer-events-auto! translate-y-0! opacity-100!` : cardAddButton}
      disabled={disabled}
      aria-pressed={chosen}
      // Like the bag's own control on a shop card: while it shows, the card's facts line steps aside (cardFactsBox).
      data-card-qty={chosen ? "" : undefined}
      aria-label={`${t("checkout.addOn.add")}: ${titleWords(product.title)}`}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClick();
      }}
    >
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d={chosen ? TICK : PLUS} />
      </svg>
      <span className={cardAddLabelLong}>{chosen ? t("checkout.addOn.chosen") : t("checkout.addOn.add")}</span>
      <span className={cardAddLabelShort} aria-hidden="true">
        {chosen ? t("checkout.addOn.chosen") : t("addToBagShort")}
      </span>
    </button>
  );
}
