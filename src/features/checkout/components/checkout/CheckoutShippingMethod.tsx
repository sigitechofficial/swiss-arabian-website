"use client";

import { CheckoutDispatchLine } from "./CheckoutDispatchLine";
import { CheckoutNoOptions } from "./CheckoutNoOptions";
import { PickupPointPicker, type PickupPointStyles } from "../pickup/PickupPointPicker";
import type { PickupPointView } from "../../types/pickupPoint";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { cbox, cboxHead, payMockNote, payOpt, payOptActive, payOptNote, payOptTitle, payOptions } from "@/styles/checkoutChrome";
import type { CheckoutStatus } from "../../hooks/useCheckout";
import { optionsNotKnownYet } from "../../utils/optionsNotKnownYet";
import type { DeliveryMethodOption } from "../../types/checkout";
import { leavesOnText } from "@/lib/format/closedDays";
import { deliveryEta, deliveryFeeLabel, deliveryOptionTitles } from "../../utils/methodLabels";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";

const pickupStyles: PickupPointStyles = {
  root: "flex flex-col gap-3 rounded-[10px] border border-[var(--line)] p-4 outline-none",
  title: "m-0 text-label font-medium text-[var(--ink)]",
  text: "m-0 text-caption leading-5 text-[var(--ink-2)]",
  error: "m-0 text-caption leading-5 text-[var(--ink)]",
  input: "min-h-12 rounded-[10px] border border-[var(--line)] bg-white px-4 text-base sm:text-label",
  button:
    "min-h-12 cursor-pointer rounded-[10px] border border-[var(--line)] bg-white px-4 text-label text-[var(--ink)] hover:border-[var(--ink-2)] disabled:cursor-progress disabled:opacity-55",
  link: "min-h-11 cursor-pointer self-start bg-transparent p-0 text-label text-copper underline underline-offset-4 disabled:opacity-55",
  option:
    "cursor-pointer rounded-[10px] border border-[var(--line)] bg-white px-4 py-3 hover:border-[var(--ink-2)] disabled:cursor-not-allowed disabled:opacity-55",
  optionActive: payOptActive,
  name: "m-0 text-label font-medium text-[var(--ink)]",
  tag: "shrink-0 text-caption text-[var(--ink-2)]",
  map: "h-[260px] w-full overflow-hidden rounded-[10px] border border-[var(--line)]",
  pinColor: "var(--color-terra)",
  activePinColor: "var(--sa-action-primary-hover)",
};

type CheckoutShippingMethodProps = {
  methods: DeliveryMethodOption[];
  selectedId: string | null;
  status: CheckoutStatus;
  submitting: boolean;
  currency: string | null;
  onSelect: (id: string) => void;
  /** The point to collect from, for a method that has points; a page without it offers no such method. */
  pickup?: {
    sessionId: string | null;
    countryCode: string | null;
    city: string;
    chosen: PickupPointView | null;
    onChoose: (methodId: string, pointId: string) => Promise<boolean>;
  };
};

export function CheckoutShippingMethod({
  methods,
  selectedId,
  status,
  submitting,
  currency,
  onSelect,
  pickup,
}: CheckoutShippingMethodProps) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const titles = deliveryOptionTitles(methods);
  const selected = methods.find((method) => method.zoneDeliveryMethodId === selectedId);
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
            methodCode={selected?.methodCode}
            className="m-0 text-label leading-5 text-[var(--ink-2)]"
          />
          {pickup && selected?.needsPickupPoint ? (
            <PickupPointPicker
              key={selected.zoneDeliveryMethodId}
              sessionId={pickup.sessionId}
              deliveryMethodId={selected.deliveryMethodId}
              countryCode={pickup.countryCode}
              city={pickup.city}
              chosen={pickup.chosen}
              disabled={submitting}
              onChoose={(pointId) => pickup.onChoose(selected.zoneDeliveryMethodId, pointId)}
              styles={pickupStyles}
            />
          ) : null}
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
