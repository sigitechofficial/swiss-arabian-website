"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { intlLocale } from "@/lib/i18n/locales";
import type { Translator } from "@/lib/i18n/messages";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { formatMarketDate } from "@/lib/format/marketDate";
import { formatMoney } from "@/lib/format/money";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";

import type { SubscriberBenefitKey, SubscriberBenefitsView } from "../types/subscription.types";
import { useSubscriberBenefits } from "../hooks/useSubscriberBenefits";
import { SubscriptionErrorNotice } from "./SubscriptionStates";

type BenefitTerms = Record<string, unknown>;

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

/** The benefit's name and one line on what it gives, with the market's terms. */
export function subscriberBenefitCopy(
  benefit: SubscriberBenefitKey,
  t: Translator,
  terms: BenefitTerms = {},
): { title: string; text: string } {
  switch (benefit) {
    case "FREE_DELIVERY": {
      const min = text(terms.minOrderAmount);
      const amount = min ? formatMoney(min, text(terms.currencyCode)) : "";
      const chosen = terms.allProducts === false;
      const line = chosen
        ? amount
          ? t("subs.benefits.freeDelivery.chosenMin", { amount })
          : t("subs.benefits.freeDelivery.chosen")
        : amount
          ? t("subs.benefits.freeDelivery.min", { amount })
          : t("subs.benefits.freeDelivery.text");
      return { title: t("subs.benefits.freeDelivery.title"), text: line };
    }
    case "FREE_SAMPLES": {
      const min = text(terms.minOrderAmount);
      const amount = min ? formatMoney(min, text(terms.currencyCode)) : "";
      const count = typeof terms.quantity === "number" && terms.quantity > 1 ? terms.quantity : 1;
      const line =
        count > 1
          ? amount
            ? t("subs.benefits.freeSamples.manyMin", { count, amount })
            : t("subs.benefits.freeSamples.many", { count })
          : amount
            ? t("subs.benefits.freeSamples.min", { amount })
            : t("subs.benefits.freeSamples.text");
      return { title: t("subs.benefits.freeSamples.title"), text: line };
    }
    case "BIRTHDAY_COUPON":
      return { title: t("subs.benefits.birthday.title"), text: t("subs.benefits.birthday.text") };
    case "EARLY_ACCESS":
      return { title: t("subs.benefits.earlyAccess.title"), text: t("subs.benefits.earlyAccess.text") };
  }
}

/**
 * Account → Subscriptions: whether the shopper is a subscriber in this market and what
 * subscribers get here. Subscribers see their benefits; a paused subscriber is told they come
 * back on resume; others see what they would get (with the sign-up link while sign-ups are
 * open). Nothing is shown to a non-subscriber when the market offers no benefits.
 */
export function SubscriberBenefitsPanel({ signupsOpen }: { signupsOpen: boolean }) {
  const t = useShopCopy();
  const state = useSubscriberBenefits();
  if (state.status === "none" || state.status === "pending") return null;
  if (state.status === "error") {
    return <SubscriptionErrorNotice error={state.error} fallback={t("subs.benefits.loadFailed")} onRetry={state.retry} />;
  }
  return <SubscriberBenefitsCard view={state.view} signupsOpen={signupsOpen} />;
}

export function SubscriberBenefitsCard({ view, signupsOpen }: { view: SubscriberBenefitsView; signupsOpen: boolean }) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const { subscriber, benefits } = view;
  const isSubscriber = subscriber.isSubscriber;
  const paused = subscriber.status === "PAUSED";
  if (!isSubscriber && !paused && benefits.length === 0) return null;

  const since = subscriber.since
    ? formatMarketDate(subscriber.since, intlLocale(locale), timeZone, { day: "numeric", month: "long", year: "numeric" })
    : null;
  const heading = isSubscriber
    ? t("subs.benefits.yours")
    : paused
      ? t("subs.benefits.paused.title")
      : t("subs.benefits.join.title");
  const intro = isSubscriber
    ? since
      ? t("subs.benefits.since", { date: since })
      : t("subs.benefits.active")
    : paused
      ? t("subs.benefits.paused.text")
      : t("subs.benefits.join.text");

  return (
    <section
      aria-labelledby="subscriber-benefits-title"
      data-testid="subscriber-benefits"
      data-subscriber={isSubscriber ? "true" : "false"}
      className="flex flex-col gap-4 rounded-[20px] border border-[#E6DCCB] bg-[#FBF7F0] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="subscriber-benefits-title" className="m-0 text-lg font-semibold">{heading}</h2>
          <p className="m-0 text-sm text-[#5A463C]">{intro}</p>
        </div>
        {isSubscriber ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#E5F0E3] px-3 py-1 text-xs font-semibold text-[#1F5B30]">
            <span className="size-2 rounded-full bg-[#1F5B30]" aria-hidden="true" />
            {t("subs.benefits.badge")}
          </span>
        ) : paused ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#F6EBD9] px-3 py-1 text-xs font-semibold text-[#7A4B0B]">
            <span className="size-2 rounded-full bg-[#B7791F]" aria-hidden="true" />
            {t("subs.status.paused")}
          </span>
        ) : null}
      </div>

      {benefits.length > 0 ? (
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3 p-0">
          {benefits.map((item) => {
            const copy = subscriberBenefitCopy(item.benefit, t, item.terms);
            return (
              <li
                key={item.benefit}
                data-benefit={item.benefit}
                className={`flex flex-col gap-1 rounded-2xl border border-[#E6DCCB] bg-white p-4 ${isSubscriber ? "" : "opacity-80"}`}
              >
                <span className="text-[15px] font-semibold">{copy.title}</span>
                <span className="text-[13px] text-[#6E5A50]">{copy.text}</span>
              </li>
            );
          })}
        </ul>
      ) : isSubscriber ? (
        <p className="m-0 text-sm text-[#6E5A50]">{t("subs.benefits.noneYet")}</p>
      ) : null}

      {!isSubscriber && !paused && signupsOpen ? (
        <LocaleLink
          href="/subscriptions"
          className="inline-flex h-11 w-fit items-center rounded-full bg-[#8E4636] px-5 text-sm font-semibold text-white no-underline"
        >
          {t("subs.benefits.join.cta")}
        </LocaleLink>
      ) : null}
    </section>
  );
}
