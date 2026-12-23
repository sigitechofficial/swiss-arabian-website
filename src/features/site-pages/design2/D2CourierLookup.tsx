"use client";

import { useId, useState } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

export type D2Courier = { partnerCode: string; name: string; trackingUrlTemplate: string };

const PLACEHOLDER = /\{\{?\s*(trackingNumber|tracking_number|awb)\s*\}?\}/gi;

/** The courier's own tracking page for this number (same placeholders as the order emails). */
export function courierTrackingUrl(template: string, trackingNumber: string): string | null {
  const url = template.replace(PLACEHOLDER, encodeURIComponent(trackingNumber.trim()));
  return /^https:\/\//i.test(url) ? url : null;
}

/**
 * "Track with courier" (Design 2): the shopper types the courier's tracking number and the courier's
 * own tracking page opens (its address from admin Shipping partners). With several couriers the
 * shopper picks theirs; a market whose couriers have no tracking address sends them to our own
 * order tracking instead.
 */
export function D2CourierLookup({ couriers }: { couriers: D2Courier[] }) {
  const t = useShopCopy();
  const inputId = useId();
  const [number, setNumber] = useState("");
  const [code, setCode] = useState(couriers[0]?.partnerCode ?? "");
  const courier = couriers.find((item) => item.partnerCode === code) ?? couriers[0];

  return (
    <section className="d2-gutter">
      <div className="relative -mt-7 flex flex-col gap-4 d2-card px-5 py-6 md:-mt-14 md:p-8">
        {courier ? (
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              const url = number.trim() ? courierTrackingUrl(courier.trackingUrlTemplate, number) : null;
              if (url) window.open(url, "_blank", "noopener,noreferrer");
            }}
          >
            {couriers.length > 1 ? (
              <div className="flex flex-wrap gap-2.5" role="group" aria-label={t("designPages.courier")}>
                {couriers.map((item) => (
                  <button
                    key={item.partnerCode}
                    type="button"
                    aria-pressed={item.partnerCode === courier.partnerCode}
                    onClick={() => setCode(item.partnerCode)}
                    className="inline-flex min-h-11 items-center rounded-full border border-d2-line-strong bg-white px-5 text-body text-d2-espresso aria-pressed:border-d2-espresso aria-pressed:bg-d2-espresso aria-pressed:text-white"
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            ) : null}
            <label htmlFor={inputId} className="text-body font-medium">
              {t("designPages.courierNumber")}
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id={inputId}
                value={number}
                onChange={(event) => setNumber(event.target.value)}
                autoComplete="off"
                placeholder={t("designPages.courierPlaceholder")}
                dir="ltr"
                required
                className="min-h-12 flex-1 rounded-md border border-d2-line-strong bg-white px-4 text-body text-d2-espresso"
              />
              <button type="submit" className="d2-btn d2-btn-primary">
                {t("designPages.trackParcel")}
              </button>
            </div>
            <p className="text-body text-d2-cocoa">{t("designPages.courierOpens", { courier: courier.name })}</p>
          </form>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-body-lg text-d2-cocoa">{t("designPages.courierUseOurTracking")}</p>
            <LocaleLink href="/track" className="d2-btn d2-btn-primary self-start">
              {t("support.trackOrder")}
            </LocaleLink>
          </div>
        )}
      </div>
    </section>
  );
}
