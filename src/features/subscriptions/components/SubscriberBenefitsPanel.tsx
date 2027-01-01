"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { accountButton } from "@/styles/accountChrome";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { intlLocale } from "@/lib/i18n/locales";
import type { Translator } from "@/lib/i18n/messages";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { formatMarketDate } from "@/lib/format/marketDate";
import { formatMoney } from "@/lib/format/money";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";

import { useApiQuery } from "@/lib/api/queryHooks";

import { getMyEarlyAccess } from "../api/subscription.api";
import { subscriptionKeys } from "../api/subscription.keys";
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
    case "BIRTHDAY_COUPON": {
      const currency = text(terms.currencyCode);
      const value = text(terms.discountValue);
      const min = text(terms.minOrderAmount);
      const amount = min ? formatMoney(min, currency) : "";
      let line = t("subs.benefits.birthday.text");
      if (value && terms.discountType === "PERCENTAGE") {
        line = amount
          ? t("subs.benefits.birthday.percentMin", { percent: value, amount })
          : t("subs.benefits.birthday.percent", { percent: value });
      } else if (value && terms.discountType === "FIXED_AMOUNT") {
        const discount = formatMoney(value, currency);
        line = amount
          ? t("subs.benefits.birthday.amountMin", { discount, amount })
          : t("subs.benefits.birthday.amount", { discount });
      }
      return { title: t("subs.benefits.birthday.title"), text: line };
    }
    case "EARLY_ACCESS": {
      const days = typeof terms.windowDays === "number" && terms.windowDays > 0 ? terms.windowDays : null;
      return {
        title: t("subs.benefits.earlyAccess.title"),
        text: days ? t("subs.benefits.earlyAccess.days", { count: days }) : t("subs.benefits.earlyAccess.text"),
      };
    }
  }
}

/**
 * Account → Subscriptions: whether the shopper is a subscriber in this market and what
 * subscribers get here. Subscribers see their benefits; a paused subscriber is told they come
 * back on resume; others see what they would get (with the sign-up link while sign-ups are
 * open). Nothing is shown to a non-subscriber when the market offers no benefits.
 */
export function SubscriberBenefitsPanel({ signupsOpen, embedded = false }: { signupsOpen: boolean; embedded?: boolean }) {
  const t = useShopCopy();
  const state = useSubscriberBenefits();
  if (state.status === "none" || state.status === "pending") return null;
  if (state.status === "error") {
    return <SubscriptionErrorNotice error={state.error} fallback={t("subs.benefits.loadFailed")} onRetry={state.retry} />;
  }
  return <SubscriberBenefitsCard view={state.view} signupsOpen={signupsOpen} embedded={embedded} />;
}

/**
 * `embedded`: only the benefit rows, inside the page's empty-state block (which carries the heading's
 * job and the one "See plans" button); no box, heading or button of its own.
 */
export function SubscriberBenefitsCard({
  view,
  signupsOpen,
  embedded = false,
}: {
  view: SubscriberBenefitsView;
  signupsOpen: boolean;
  embedded?: boolean;
}) {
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

  if (embedded) {
    return benefits.length > 0 ? <BenefitRows view={view} isSubscriber={isSubscriber} /> : null;
  }

  return (
    <section
      aria-labelledby="subscriber-benefits-title"
      data-testid="subscriber-benefits"
      data-subscriber={isSubscriber ? "true" : "false"}
      className="flex flex-col gap-4 rounded-[8px] bg-white shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)] p-5 in-[[data-brand=sapil]]:bg-section-soft in-[[data-brand=sapil]]:shadow-none in-[[data-brand=sapil]]:rounded-[20px] in-[[data-brand=sapil]]:border in-[[data-brand=sapil]]:border-sa-border"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="subscriber-benefits-title" className="m-0 text-body-lg font-medium in-[[data-brand=sapil]]:text-lg in-[[data-brand=sapil]]:font-semibold">{heading}</h2>
          <p className="m-0 text-sm text-sa-secondary">{intro}</p>
        </div>
        {isSubscriber ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--sa-action-success)_14%,transparent)] px-3 py-1 text-xs font-semibold text-[var(--sa-action-success)]">
            <span className="size-2 rounded-full bg-[var(--sa-action-success)]" aria-hidden="true" />
            {t("subs.benefits.badge")}
          </span>
        ) : paused ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--sa-action-warning)_16%,transparent)] px-3 py-1 text-xs font-semibold text-sa-primary">
            <span className="size-2 rounded-full bg-[var(--sa-action-warning)]" aria-hidden="true" />
            {t("subs.status.paused")}
          </span>
        ) : null}
      </div>

      {benefits.length > 0 ? (
        <BenefitRows view={view} isSubscriber={isSubscriber} />
      ) : isSubscriber ? (
        <p className="m-0 text-sm text-sa-secondary">{t("subs.benefits.noneYet")}</p>
      ) : null}

      {!isSubscriber && !paused && signupsOpen ? (
        <LocaleLink
          href="/subscriptions#plans"
          className={`${accountButton} w-fit`}
        >
          {t("subs.benefits.join.cta")}
        </LocaleLink>
      ) : null}
    </section>
  );
}

/** The market's subscriber benefits, one hairline row each (Sapil: its tiles). */
function BenefitRows({ view, isSubscriber }: { view: SubscriberBenefitsView; isSubscriber: boolean }) {
  const t = useShopCopy();
  const { benefits } = view;
  return (
    <ul className="m-0 flex w-full list-none flex-col p-0 in-[[data-brand=sapil]]:grid in-[[data-brand=sapil]]:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] in-[[data-brand=sapil]]:gap-3">
      {benefits.map((item) => {
        const copy = subscriberBenefitCopy(item.benefit, t, item.terms);
        return (
          <li
            key={item.benefit}
            data-benefit={item.benefit}
            className="flex flex-col gap-1 border-t border-[var(--line)] py-3 first:border-t-0 first:pt-0 last:pb-0 in-[[data-brand=sapil]]:rounded-2xl in-[[data-brand=sapil]]:border in-[[data-brand=sapil]]:border-sa-border in-[[data-brand=sapil]]:bg-surface in-[[data-brand=sapil]]:p-4"
          >
            <span className="text-body-sm font-medium in-[[data-brand=sapil]]:text-body in-[[data-brand=sapil]]:font-semibold">{copy.title}</span>
            <span className="text-label text-sa-secondary">{copy.text}</span>
            {item.benefit === "BIRTHDAY_COUPON" && isSubscriber ? (
              <BirthdayDetail birthday={view.birthday ?? null} />
            ) : null}
            {item.benefit === "EARLY_ACCESS" && isSubscriber ? <EarlyAccessDetail zoneCode={view.zoneCode} /> : null}
          </li>
        );
      })}
    </ul>
  );
}

/** The subscriber's own birthday code while it works, or the ask to add a date of birth. */
function BirthdayDetail({ birthday }: { birthday: SubscriberBenefitsView["birthday"] }) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  if (!birthday) return null;
  if (birthday.coupon) {
    // The last day is a calendar day of the market: read at noon there, so it never shifts a day.
    const date = formatMarketDate(`${birthday.coupon.endsOn}T12:00:00Z`, intlLocale(locale), timeZone, {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    return (
      <span className="mt-1 flex flex-col gap-1" data-testid="birthday-code">
        <span dir="ltr" className="w-fit rounded-lg border border-dashed border-sa-input bg-section-soft px-2.5 py-1 font-mono text-sm font-semibold tracking-wide text-sa-primary">
          {birthday.coupon.code}
        </span>
        <span className="text-label text-sa-secondary">{t("subs.benefits.birthday.yourCode", { date })}</span>
      </span>
    );
  }
  if (!birthday.dateOfBirthSet) {
    return (
      <span className="mt-1 flex flex-col gap-1" data-testid="birthday-add-dob">
        <span className="text-label text-sa-secondary">{t("subs.benefits.birthday.addDob")}</span>
        <LocaleLink href="/account/profile" className="w-fit text-label font-semibold text-terra underline underline-offset-2">
          {t("subs.benefits.birthday.addDobCta")}
        </LocaleLink>
      </span>
    );
  }
  return null;
}

/** The launches open to the subscriber now, each with its early-access page and public date. */
function EarlyAccessDetail({ zoneCode }: { zoneCode: string }) {
  const t = useShopCopy();
  const language = useShopLocale();
  const timeZone = useMarketTimeZone();
  const query = useApiQuery(subscriptionKeys.earlyAccess(zoneCode, language), () => getMyEarlyAccess(zoneCode, language), {
    enabled: Boolean(zoneCode),
    staleTime: 60_000,
  });
  const items = query.data ?? [];
  if (!items.length) return null;
  return (
    <ul className="m-0 mt-1 flex list-none flex-col gap-2 p-0" data-testid="early-access-launches">
      {items.map((item) => {
        const date = formatMarketDate(item.publicAt, intlLocale(language), timeZone, { day: "numeric", month: "long" });
        return (
          <li key={item.launchId} className="flex flex-col gap-0.5">
            <LocaleLink
              href={`/early-access/${encodeURIComponent(item.product.slug)}`}
              className="w-fit text-label font-semibold text-terra underline underline-offset-2"
            >
              {titleWords(item.product.title)}
            </LocaleLink>
            <span className="text-label text-sa-secondary">{t("subs.benefits.earlyAccess.everyoneFrom", { date })}</span>
          </li>
        );
      })}
    </ul>
  );
}
