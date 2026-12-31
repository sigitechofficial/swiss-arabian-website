"use client";

import type { MessageKey } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { COMMUNICATION_PREFERENCES_ID, useCommunicationPreferences } from "../hooks/useCommunicationPreferences";
import { ACCOUNT_PHONES_ID } from "../hooks/useCustomerPhones";
import { tapArea } from "@/styles/tapArea";
import type { MarketingChannel } from "../types/customerAccount";

/** Label per channel; the list itself comes from the backend (channels in use). */
export const MARKETING_CHANNEL_LABEL: Record<MarketingChannel, MessageKey> = {
  EMAIL: "account.consent.email",
  SMS: "account.consent.sms",
  WHATSAPP: "account.consent.whatsapp",
  PUSH: "account.consent.push",
};

/**
 * Swiss Arabian's communication preferences: one switch per channel the shopper
 * manages (the backend's list). Each switch saves at once and shows what will really happen
 * (shared useCommunicationPreferences).
 */
export function AccountConsentsSection() {
  const t = useShopCopy();
  const prefs = useCommunicationPreferences();

  return (
    <div id={COMMUNICATION_PREFERENCES_ID}>
      <p className="max-w-[660px] text-caption text-sa-secondary">{t("account.consent.intro")}</p>

      {prefs.loading ? (
        <p className="mt-4 text-caption text-sa-secondary">{t("account.consent.loading")}</p>
      ) : prefs.failed ? (
        <p className="mt-4 text-caption text-red-600" role="alert">
          {t("account.consent.loadFailed")}{" "}
          <button type="button" className="cursor-pointer underline" onClick={prefs.retry}>
            {t("account.consent.retry")}
          </button>
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {prefs.channels.map(({ channel, subscribed, text, needsPhone }) => {
            const saving = prefs.savingChannel === channel;
            // No number to write to: the way to add one instead of a switch that would be refused.
            if (needsPhone && !subscribed)
              return (
                <li key={channel} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-label text-sa-primary">
                  <span>{t(MARKETING_CHANNEL_LABEL[channel])}</span>
                  <a href={`#${ACCOUNT_PHONES_ID}`} className={`${tapArea} text-terra hover:underline`}>
                    {t("account.consent.phoneFirst")}
                  </a>
                </li>
              );
            return (
              <li key={channel}>
                <label className="flex cursor-pointer items-center justify-between gap-4 text-label text-sa-primary">
                  <span>{text ?? t(MARKETING_CHANNEL_LABEL[channel])}</span>
                  <input
                    type="checkbox"
                    role="switch"
                    aria-checked={subscribed}
                    checked={subscribed}
                    disabled={saving}
                    onChange={(event) => prefs.setSubscribed(channel, event.target.checked)}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`relative inline-flex h-6 w-11 flex-none items-center rounded-full transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sa-primary ${
                      subscribed ? "bg-sa-primary" : "bg-sa-border"
                    } ${saving ? "opacity-60" : ""}`}
                  >
                    <span
                      className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        subscribed ? "translate-x-[22px] rtl:-translate-x-[22px]" : "translate-x-0.5 rtl:-translate-x-0.5"
                      }`}
                    />
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
