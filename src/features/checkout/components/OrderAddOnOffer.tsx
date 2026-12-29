"use client";

import { useState } from "react";
import { titleWords } from "@/lib/i18n/wordCase";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { ShopperPrice } from "@/features/catalog/components/ShopperPrice";
import type { ProductSummary } from "@/features/catalog/types/product";
import { SizedImage } from "@/components/ui/SizedImage";
import { BusyLabel } from "@/components/ui/BusyContent";
import {
  ocCard,
  ocLine,
  ocLineBody,
  ocLineMedia,
  ocLineName,
  ocLineSub,
  checkoutCta,
  checkoutCtaGhost,
  checkoutNote,
} from "@/styles/checkoutChrome";
import { orderNotice, orderNoticeTone } from "@/styles/accountChrome";
import type { OrderResponse } from "../types/checkout";
import { useOrderAddOn } from "../hooks/useOrderAddOn";
import { paysOffline } from "../hooks/useOrderConfirmation";

/**
 * Thank-you page offer (UAE-G1458), Swiss Arabian: the market's offered products for the order just placed. One tap
 * asks to confirm; confirming places a linked order with the same details and payment method (it ships with this
 * order, no delivery fee) and opens its payment, or for cash on delivery its own order page.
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
  const offer = useOrderAddOn(order, { enabled });
  const [confirming, setConfirming] = useState<string | null>(null);
  if (!offer.open) return null;
  const cod = paysOffline(order.selectedPaymentMethod);

  return (
    <section className={ocCard} aria-labelledby="order-add-on" data-testid="order-add-on">
      <h2 id="order-add-on">{t("checkout.addOn.title")}</h2>
      <p className="m-0 mb-1 text-label text-[var(--ink,#241f1b)]">{t("checkout.addOn.intro")}</p>
      <p className={`${checkoutNote} m-0 mb-3`}>
        {t("checkout.addOn.paidWith", { method: paymentText })}
        {offer.minutesLeft != null ? <> · {t("checkout.addOn.minutesLeft", { count: offer.minutesLeft })}</> : null}
      </p>
      {offer.failure ? (
        <p className={`${orderNotice} ${orderNoticeTone.error} mb-3`} role="alert">
          {offer.failure === "closed"
            ? t("checkout.addOn.closed")
            : offer.failure === "failed"
              ? t("checkout.addOn.failed")
              : offer.failure.message}
        </p>
      ) : null}
      <ul className="m-0 list-none p-0" role="list">
        {offer.products.map((product) => (
          <OfferLine
            key={product.id}
            product={product}
            confirming={confirming === product.id}
            busy={offer.adding === product.id}
            disabled={Boolean(offer.adding)}
            cod={cod}
            onAsk={() => {
              offer.dismissFailure();
              setConfirming(product.id);
            }}
            onCancel={() => setConfirming(null)}
            onConfirm={() => void offer.add(product)}
          />
        ))}
      </ul>
    </section>
  );
}

function OfferLine({
  product,
  confirming,
  busy,
  disabled,
  cod,
  onAsk,
  onCancel,
  onConfirm,
}: {
  product: ProductSummary;
  confirming: boolean;
  busy: boolean;
  disabled: boolean;
  cod: boolean;
  onAsk: () => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const t = useShopCopy();
  const image = product.imageUrl ?? product.imageUrls?.[0] ?? null;
  const name = titleWords(product.title);
  return (
    <li className={`${ocLine} grid-cols-[56px_minmax(0,1fr)] sm:grid-cols-[56px_minmax(0,1fr)_auto]`}>
      <span className={ocLineMedia}>
        {image ? <SizedImage width={56} src={image} alt="" /> : <span aria-hidden="true">{name.charAt(0)}</span>}
      </span>
      <span className={ocLineBody}>
        <span className={ocLineName}>{name}</span>
        {product.subtitle ? <span className={ocLineSub}>{product.subtitle}</span> : null}
        <ShopperPrice product={product} className="text-label" nowClassName="font-medium text-copper" />
      </span>
      <span className="col-span-2 flex flex-wrap justify-end gap-2 sm:col-span-1">
        {confirming ? (
          <>
            <button type="button" className={`${checkoutCtaGhost} min-h-10 px-4`} disabled={busy} onClick={onCancel}>
              <span>{t("checkout.addOn.cancel")}</span>
            </button>
            <button
              type="button"
              className={`${checkoutCta} min-h-10 px-4`}
              disabled={disabled}
              aria-describedby={`add-on-${product.id}`}
              onClick={onConfirm}
            >
              <BusyLabel busy={busy} status={t("checkout.addOn.adding")}>
                {cod ? t("checkout.addOn.confirmCod") : t("checkout.addOn.confirmPay")}
              </BusyLabel>
            </button>
            <span id={`add-on-${product.id}`} className={`${checkoutNote} w-full text-end`}>
              {cod ? t("checkout.addOn.confirmCodHint") : t("checkout.addOn.confirmPayHint")}
            </span>
          </>
        ) : (
          <button type="button" className={`${checkoutCtaGhost} min-h-10 px-4`} disabled={disabled} onClick={onAsk}>
            <span>{t("checkout.addOn.add")}</span>
          </button>
        )}
      </span>
    </li>
  );
}
