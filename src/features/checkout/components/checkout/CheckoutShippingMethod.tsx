"use client";

import { CheckoutDispatchLine } from "./CheckoutDispatchLine";
import { CheckoutNoOptions } from "./CheckoutNoOptions";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { cbox, cboxHead, payMockNote, payOpt, payOptActive, payOptNote, payOptTitle, payOptions } from "@/styles/checkoutChrome";
import type { CheckoutStatus } from "../../hooks/useCheckout";
import { optionsNotKnownYet } from "../../utils/optionsNotKnownYet";
import type { DeliveryMethodOption } from "../../types/checkout";
import { leavesOnText } from "@/lib/format/closedDays";
import { deliveryEta, deliveryFeeLabel, deliveryOptionTitles } from "../../utils/methodLabels";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";

type CheckoutShippingMethodProps = {
  methods: DeliveryMethodOption[];
  selectedId: string | null;
  status: CheckoutStatus;
  submitting: boolean;
  currency: string | null;
  onSelect: (id: string) => void;
};

export function CheckoutShippingMethod({
  methods,
  selectedId,
  status,
  submitting,
  currency,
  onSelect,
}: CheckoutShippingMethodProps) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const titles = deliveryOptionTitles(methods);
  return (
    <section className={cbox}>
      <header className={cboxHead}>
        <h2>{t("checkout.shipping.title")}</h2>
      </header>
      {methods.length ? (
        <div className={payOptions} role="radiogroup" aria-label={t("checkout.shipping.methods")}>
          {methods.map((method) => {
            const title = titles.get(method.zoneDeliveryMethodId) ?? method.displayName;
            const active = method.zoneDeliveryMethodId === selectedId;
            const eta = deliveryEta(method, t, locale);
            return (
              <label key={method.zoneDeliveryMethodId} className={`${payOpt} ${active ? payOptActive : ""}`}>
                <input
                  type="radio"
                  name="deliveryMethod"
                  value={method.zoneDeliveryMethodId}
                  checked={active}
                  disabled={submitting}
                  onChange={() => onSelect(method.zoneDeliveryMethodId)}
                  // Name the option by what the shopper sees, never by the method id in `value`.
                  aria-label={title}
                  aria-describedby={`ship-opt-note-${method.zoneDeliveryMethodId}`}
                />
                <span>
                  <span className={payOptTitle}>{title}</span>
                  <span id={`ship-opt-note-${method.zoneDeliveryMethodId}`} className={payOptNote}>
                    {[eta, leavesOnText(method.metadata?.leavesOn, t, locale), deliveryFeeLabel(method, currency, t)].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </label>
            );
          })}
          <CheckoutDispatchLine
            methodCode={methods.find((method) => method.zoneDeliveryMethodId === selectedId)?.methodCode}
            className="m-0 text-label leading-5 text-[var(--ink-2)]"
          />
        </div>
      ) : (
        optionsNotKnownYet(status) ? (
          <p className={payMockNote}>{t("checkout.shipping.loading")}</p>
        ) : (
          <CheckoutNoOptions message={t("checkout.shipping.none")} />
        )
      )}
    </section>
  );
}
