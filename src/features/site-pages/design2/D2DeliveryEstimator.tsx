"use client";

import { useId, useState } from "react";
import { formatMoney } from "@/lib/format/money";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { deliveryFeeText } from "@/lib/format/deliveryFee";
import type { D2EstimatorMethod } from "./estimatorMethod";

/** "15:00" in the page's language and clock style. */
function clockTime(time: string, locale: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  try {
    return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(
      new Date(Date.UTC(2000, 0, 1, hours, minutes)),
    );
  } catch {
    return time;
  }
}

const pillBase =
  "inline-flex cursor-pointer items-center justify-center rounded-full border border-d2-line-strong bg-white text-center text-d2-espresso hover:border-d2-espresso focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-d2-copper aria-pressed:border-d2-espresso aria-pressed:bg-d2-espresso aria-pressed:text-white";
const pillSize = { normal: "min-h-11.5 px-5 py-2 text-body leading-5.5", dense: "min-h-9 px-3.5 py-1 text-label leading-4.5" };

/**
 * "How should we deliver?" × "When will you order?" × the order value (Design 2, Shipping): the
 * delivery time and charge the market's own settings give. Checkout stays the authority per address.
 */
export function D2DeliveryEstimator({
  methods,
  currencyCode,
  methodHeading,
  whenHeading,
  valueHeading,
  resultEyebrow,
  place = null,
  dense = false,
}: {
  methods: D2EstimatorMethod[];
  currencyCode: string | null;
  methodHeading: string;
  whenHeading: string;
  valueHeading: string;
  resultEyebrow: string | null;
  /** The market's place ("UAE"): the cut-off times are its clock, so the heading says so. */
  place?: string | null;
  /** Smaller type and spacing, no eyebrow: the compact policy pages (owner 2026-12-29). */
  dense?: boolean;
}) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const sliderId = useId();
  const [code, setCode] = useState(methods[0]?.code ?? "");
  const [late, setLate] = useState(false);
  const method = methods.find((item) => item.code === code) ?? methods[0];
  const top = Math.max(...methods.map((item) => item.freeFrom ?? 0));
  const max = top > 0 ? Math.ceil((top * 2) / 50) * 50 : 1000;
  const [value, setValue] = useState(() => (top > 0 ? Math.round((top * 0.7) / 10) * 10 : 200));
  if (!method) return null;
  const pill = `${pillBase} ${dense ? pillSize.dense : pillSize.normal}`;

  const money = (amount: number) => formatMoney(amount, currencyCode, { locale, trimWholeAmounts: true });
  const past = late && Boolean(method.cutoff);
  // On a closed day the order leaves on the next open day, whatever the time.
  const closedToday = Boolean(method.wait?.before);
  const lateDays = (past && !closedToday ? 1 : 0) + ((past ? method.wait?.after : method.wait?.before) ?? 0);
  const min = method.minDays == null ? null : method.minDays + lateDays;
  const maxDays = method.maxDays == null ? min : method.maxDays + lateDays;
  const title =
    min == null && maxDays == null
      ? null
      : maxDays === 1 && (min ?? 1) <= 1
        ? t("designPages.estimateNextDay")
        : min != null && maxDays != null && min !== maxDays
          ? t("designPages.estimateDaysRange", { min, max: maxDays })
          : t("designPages.estimateDays", { count: maxDays ?? min ?? 0 });
  const free = method.freeFrom != null && value >= method.freeFrom;
  const charge = free
    ? null
    : deliveryFeeText({ fee: method.fee?.toString(), feeByWeight: method.feeByWeight }, currencyCode, t, { locale, trimWholeAmounts: true });

  return (
    <section className="d2-gutter">
      <div className="relative -mt-7 grid grid-cols-1 overflow-hidden d2-card md:-mt-14 lg:grid-cols-[1.5fr_1fr]">
        <div className={`flex flex-col justify-center ${dense ? "gap-4 p-4 md:p-6" : "gap-6 p-6 md:p-8"}`}>
          {methods.length ? (
            <fieldset className="flex flex-col gap-3">
              <legend className={`mb-3 ${dense ? "text-body leading-5.5 font-normal" : "text-title-sm leading-6.5 font-medium"}`}>{methodHeading}</legend>
              <div className="flex flex-wrap gap-2.5">
                {methods.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    aria-pressed={item.code === method.code}
                    onClick={() => setCode(item.code)}
                    className={pill}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}
          {method.cutoff ? (
            <fieldset className="flex flex-col gap-3">
              <legend className={`mb-3 ${dense ? "text-body leading-5.5 font-normal" : "text-title-sm leading-6.5 font-medium"}`}>{whenHeading}
                {place ? (
                  <>
                    {" "}
                    {t("designPages.marketTime", { place })}
                  </>
                ) : null}
              </legend>
              <div className="flex flex-wrap gap-2.5">
                <button type="button" aria-pressed={!late} onClick={() => setLate(false)} className={pill}>
                  {t("designPages.beforeCutoff", { time: clockTime(method.cutoff, locale) })}
                </button>
                <button type="button" aria-pressed={late} onClick={() => setLate(true)} className={pill}>
                  {t("designPages.afterCutoff", { time: clockTime(method.cutoff, locale) })}
                </button>
              </div>
            </fieldset>
          ) : null}
          {method.freeFrom != null || method.fee != null ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-4">
                <label htmlFor={sliderId} className={dense ? "text-body leading-5.5 font-normal" : "text-title-sm leading-6.5 font-medium"}>
                  {valueHeading}
                </label>
                <output htmlFor={sliderId} className={`${dense ? "text-body" : "text-title-sm"} text-d2-copper`}>
                  <bdi>{money(value)}</bdi>
                </output>
              </div>
              <input
                id={sliderId}
                type="range"
                min={0}
                max={max}
                step={10}
                value={value}
                onChange={(event) => setValue(Number(event.target.value))}
                className="w-full accent-d2-copper"
              />
            </div>
          ) : null}
        </div>
        <div
          aria-live="polite"
          className={`flex flex-col justify-between border-d2-line bg-d2-ivory max-lg:border-t lg:border-s ${dense ? "gap-4 p-4 md:p-6" : "gap-6 p-6 md:p-8"}`}
        >
          <div className="flex flex-col gap-2.5">
            {resultEyebrow && !dense ? <p className="d2-eyebrow text-d2-copper">{resultEyebrow}</p> : null}
            {title ? (
              <p
                className={
                  dense
                    ? "text-title-lg leading-8 font-light text-d2-copper"
                    : title.length > 10
                      ? "text-display leading-10.5 font-light text-d2-copper"
                      : "text-d2-figure leading-12 font-light text-d2-copper"
                }
              >
                {title}
              </p>
            ) : null}
            {method.cutoff ? (
              <p className={dense ? "text-body-sm leading-5.5 text-d2-cocoa" : "text-body-lg leading-6.75 text-d2-cocoa"}>
                {late ? t("designPages.dispatchNextDay") : t("designPages.dispatchToday")}
              </p>
            ) : null}
          </div>
          {method.freeFrom != null || method.fee != null ? (
            <div className="flex flex-col gap-1.5 border-t border-d2-line pt-5">
              <p className={`flex items-baseline justify-between gap-4 ${dense ? "text-body" : "text-title-sm"}`}>
                <span>{t("designPages.shippingCharge")}</span>
                <bdi>{charge ?? t("designPages.free")}</bdi>
              </p>
              {method.freeFrom != null ? (
                <p className={dense ? "text-body-sm leading-5.5 text-d2-cocoa" : "text-body leading-6 text-d2-cocoa"}>
                  {free
                    ? t("designPages.freeReached")
                    : t("designPages.addForFree", { money: money(method.freeFrom - value) })}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
