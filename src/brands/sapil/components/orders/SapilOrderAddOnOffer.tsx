"use client";

import { useState } from "react";
import { useOrderAddOn } from "@/features/checkout/hooks/useOrderAddOn";
import { paysOffline } from "@/features/checkout/hooks/useOrderConfirmation";
import type { OrderResponse } from "@/features/checkout/types/checkout";
import type { ProductSummary } from "@/features/catalog/types/product";
import { SizedImage } from "@/components/ui/SizedImage";
import { BusyLabel } from "@/components/ui/BusyContent";
import { Button } from "../../ui";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SapilShopperPrice } from "../shared/SapilShopperPrice";

const SMALL = "!h-[40px] !px-[16px] !text-[14px]";

/**
 * Thank-you page offer (UAE-G1458), Sapil: the market's offered products for the order just placed (shared
 * `useOrderAddOn`). Confirming places a linked order with the same details and payment method; it ships with this
 * order, with no delivery fee, and its payment opens next (cash on delivery: its own order page).
 */
export function SapilOrderAddOnOffer({
  order,
  paymentText,
  enabled,
}: {
  order: OrderResponse;
  paymentText: string;
  enabled: boolean;
}) {
  const t = useSapilCopy();
  const offer = useOrderAddOn(order, { enabled });
  const [confirming, setConfirming] = useState<string | null>(null);
  if (!offer.open) return null;
  const cod = paysOffline(order.selectedPaymentMethod);

  return (
    <section
      className="bg-sapil-p-butter rounded-[24px] py-[24px] px-[26px] mb-[20px] max-900:p-[20px]"
      aria-labelledby="sapil-add-on"
      data-testid="order-add-on"
    >
      <h2 id="sapil-add-on" className="font-sapil-sans font-[700] text-[20px] leading-[normal] tracking-[-.02em] mb-[4px]">
        {t("account.addOnTitle")}
      </h2>
      <p className="text-sapil-ink-2 text-[15px]">{t("account.addOnIntro")}</p>
      <p className="text-sapil-muted text-[13px] mt-[4px]">
        {t("account.addOnPaidWith", { method: paymentText })}
        {offer.minutesLeft != null ? <> · {t("account.addOnMinutesLeft", { count: offer.minutesLeft })}</> : null}
      </p>
      {offer.failure ? (
        <p role="alert" className="bg-sapil-white rounded-[16px] py-[12px] px-[16px] mt-[12px] text-[14px]">
          {offer.failure === "closed"
            ? t("account.addOnClosed")
            : offer.failure === "failed"
              ? t("account.addOnFailed")
              : offer.failure.message}
        </p>
      ) : null}
      <ul className="list-none grid gap-[12px] mt-[16px] grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))]">
        {offer.products.map((product) => (
          <OfferTile
            key={product.id}
            product={product}
            cod={cod}
            confirming={confirming === product.id}
            busy={offer.adding === product.id}
            disabled={Boolean(offer.adding)}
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

function OfferTile({
  product,
  cod,
  confirming,
  busy,
  disabled,
  onAsk,
  onCancel,
  onConfirm,
}: {
  product: ProductSummary;
  cod: boolean;
  confirming: boolean;
  busy: boolean;
  disabled: boolean;
  onAsk: () => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const t = useSapilCopy();
  const image = product.imageUrl ?? product.imageUrls?.[0] ?? null;
  return (
    <li className="bg-sapil-white rounded-[20px] p-[14px] grid grid-cols-[72px_minmax(0,1fr)] gap-[14px] items-center">
      <span className="w-[72px] h-[72px] rounded-[14px] bg-sapil-tile overflow-hidden grid place-items-center [&_img]:w-full [&_img]:h-full [&_img]:object-contain">
        {image ? <SizedImage width={72} src={image} alt="" /> : null}
      </span>
      <span className="min-w-0 flex flex-col gap-[2px]">
        <b className="text-[15px] font-[600] leading-[1.3]">{product.title}</b>
        {product.subtitle ? <small className="text-[13px] text-sapil-muted">{product.subtitle}</small> : null}
        <SapilShopperPrice product={product} className="text-[15px] font-[600] tabular-nums" />
      </span>
      <span className="col-span-2 flex flex-wrap gap-[8px] justify-end items-center">
        {confirming ? (
          <>
            <small className="text-[13px] text-sapil-ink-2 me-auto">
              {cod ? t("account.addOnConfirmCodHint") : t("account.addOnConfirmPayHint")}
            </small>
            <Button variant="line" className={SMALL} disabled={busy} onClick={onCancel}>
              {t("account.addOnCancel")}
            </Button>
            <Button className={SMALL} disabled={disabled} onClick={onConfirm}>
              <BusyLabel busy={busy} status={t("account.addOnAdding")}>
                {cod ? t("account.addOnConfirmCod") : t("account.addOnConfirmPay")}
              </BusyLabel>
            </Button>
          </>
        ) : (
          <Button variant="line" className={SMALL} disabled={disabled} onClick={onAsk}>
            {t("account.addOnAdd")}
          </Button>
        )}
      </span>
    </li>
  );
}
