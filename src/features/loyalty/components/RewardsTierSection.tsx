"use client";

import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { formatMoney } from "@/lib/format/money";
import { knownText } from "@/lib/i18n/formErrors";
import type { Translator } from "@/lib/i18n/messages";
import { isRtl } from "@/lib/i18n/locales";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  hasLoyaltyTier,
  type LoyaltyTierHistoryView,
  type LoyaltyTierView,
  type LoyaltyWalletView,
} from "../types/loyalty";
import { MediaImage } from "@/components/ui/MediaImage";

import { useStorefrontLogo } from "@/lib/storefront/StorefrontHostProvider";
import { rewardsDate } from "../utils/loyaltyDates";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { tapArea } from "@/styles/tapArea";

function windowCopy(days: number, t: Translator): string {
  return t("loyalty.window", { count: days });
}

const MEDAL_FILLS = ["#c9a36a", "#d7d7d7", "#d4b15a", "#eceae6", "#f3f1ee"];

function MembershipTiers({ wallet }: { wallet: LoyaltyWalletView }) {
  const logo = useStorefrontLogo();
  const marketCurrency = useMarketCurrency();
  const t = useShopCopy();
  const rtl = isRtl(useShopLocale());
  const tier = wallet.tier;
  const steps = tier?.steps ?? [];
  if (!tier || steps.length === 0) return null;

  const currency = wallet.currencyCode ?? marketCurrency;
  const currentIndex = steps.findIndex(
    (step) => step.name === tier.current?.name,
  );
  const nextIndex = tier.next
    ? steps.findIndex((step) => step.name === tier.next?.name)
    : -1;
  const remaining =
    tier.next && tier.remainingAmount != null
      ? t("loyalty.awayFrom", { amount: formatMoney(tier.remainingAmount, currency), tier: tier.next.name })
      : null;
  const count = steps.length;
  const center = (index: number) => ((index + 0.5) / count) * 100;
  const trackStart = center(0);
  const trackEnd = center(count - 1);
  const segmentEnd =
    currentIndex >= 0 && nextIndex > currentIndex
      ? nextIndex
      : currentIndex >= 0
        ? currentIndex
        : count - 1;
  const progress = tier.next
    ? Math.min(100, Math.max(0, tier.progressPercent ?? 0)) / 100
    : 1;
  const thumb =
    currentIndex >= 0
      ? center(currentIndex) +
        (center(segmentEnd) - center(currentIndex)) * progress
      : trackEnd;
  const thumbLeft = `${thumb}%`;

  return (
    <section
      className="overflow-hidden rounded-lg border border-[#eadfce] bg-[#f6f0e6] px-4 py-5 sm:px-7 sm:py-6"
      aria-label={t("loyalty.tiers")}
    >
      {tier.qualificationWindowDays != null &&
      tier.qualificationWindowDays > 0 ? (
        <p className="text-end text-caption text-[#8a7764]">
          {t("loyalty.qualification", { window: windowCopy(tier.qualificationWindowDays, t) })}
        </p>
      ) : null}

      <div className="mt-2 overflow-x-auto pb-1">
        <div className="relative min-w-[560px] pt-12">
          {remaining ? (
            <p
              className="absolute top-0 z-30 whitespace-nowrap rounded-md bg-[#8d5a32] px-2.5 py-1 text-caption font-semibold text-white"
              style={{
                insetInlineStart: thumbLeft,
                // Logical: the label leans away from the track's start in either direction.
                transform:
                  thumb < 22
                    ? "translateX(0)"
                    : thumb > 78
                      ? `translateX(${rtl ? "100%" : "-100%"})`
                      : `translateX(${rtl ? "50%" : "-50%"})`,
              }}
            >
              {remaining}
            </p>
          ) : null}
          {remaining ? (
            <span
              aria-hidden
              className="absolute z-20 w-px -translate-x-1/2 border-s border-dotted border-[#8d5a32] rtl:translate-x-1/2"
              style={{ insetInlineStart: thumbLeft, top: 28, height: 40 }}
            />
          ) : null}
          <div
            className="absolute top-[75px] z-0 h-1 -translate-y-1/2 rounded-full bg-[#e7ddd2]"
            style={{
              insetInlineStart: `${trackStart}%`,
              width: `${trackEnd - trackStart}%`,
            }}
          />
          <div
            className="absolute top-[75px] z-0 h-1.5 -translate-y-1/2 rounded-full bg-[#8d5a32]"
            style={{
              insetInlineStart: `${trackStart}%`,
              width: `${Math.max(0, thumb - trackStart)}%`,
            }}
          />
          <span
            aria-hidden
            className="absolute top-[75px] z-20 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#8d5a32] ring-4 ring-[#f3e6d4] rtl:translate-x-1/2"
            style={{ insetInlineStart: thumbLeft }}
          />
          <ol className="relative flex">
            {steps.map((step, index) => {
              const isCurrent = index === currentIndex;
              return (
                <li
                  key={`${step.name}-${step.threshold}`}
                  className="flex min-w-0 flex-1 flex-col items-center px-1"
                >
                  <div
                    className={`relative z-10 grid size-14 place-items-center rounded-full ${isCurrent ? "ring-2 ring-[#8d5a32] ring-offset-2 ring-offset-[#f6f0e6]" : ""}`}
                    style={{
                      background:
                        MEDAL_FILLS[index] ??
                        MEDAL_FILLS[MEDAL_FILLS.length - 1],
                    }}
                  >
                    <MediaImage
                      src={logo.src}
                      alt=""
                      width={28}
                      height={28}
                      className="size-7 object-contain"
                    />
                  </div>
                  <p
                    className={`mt-3 text-caption font-bold tracking-[0.14em] ${isCurrent ? "text-[#8d5a32]" : "invisible"}`}
                    aria-hidden={!isCurrent}
                  >
                    {t("loyalty.currentTierBadge")}
                  </p>
                  <p className="mt-1 text-center font-[family-name:var(--font-display)] text-body text-[#3a2e24]">
                    {step.name}
                  </p>
                  <p
                    className="mt-0.5 text-center text-caption text-[#8a7764] tabular-nums"
                    dir="ltr"
                  >
                    {formatMoney(step.threshold, currency)}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {!tier.next ? (
        <p className="mt-4 text-label leading-relaxed text-[#8a7764]">
          {t("loyalty.highestTier")}
        </p>
      ) : null}
      {tier.next ? (
        <div
          className="sr-only"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(tier.progressPercent ?? 0)}
          aria-label={t("loyalty.progressToward", { tier: tier.next.name })}
        />
      ) : null}
      {tier.qualifyingSpend != null ? (
        <p className="mt-4 text-label leading-relaxed text-[#8a7764]">
          {t("loyalty.spendSoFar")}{" "}
          <span className="font-semibold text-[#3a2e24] tabular-nums" dir="ltr">
            {formatMoney(tier.qualifyingSpend, currency)}
          </span>
        </p>
      ) : null}
    </section>
  );
}

function TierProgress({
  tier,
  currency,
}: {
  tier: LoyaltyTierView;
  currency: string | null;
}) {
  const t = useShopCopy();
  if (!tier.next) {
    return (
      <p className="mt-4 max-w-[420px] text-label leading-relaxed text-sa-secondary">
        {t("loyalty.highestTier")}
      </p>
    );
  }

  const remaining =
    tier.remainingAmount != null
      ? t("loyalty.awayFrom", { amount: formatMoney(tier.remainingAmount, currency), tier: tier.next.name })
      : null;
  const percent = tier.progressPercent ?? 0;

  return (
    <div className="mt-4 min-w-0">
      {remaining ? (
        <p className="break-words text-body font-semibold leading-relaxed text-sa-primary">
          {remaining}
        </p>
      ) : (
        <p className="text-body-sm leading-relaxed text-sa-secondary">
          {t("loyalty.keepShopping", { tier: tier.next.name })}
        </p>
      )}
      <div className="mt-3">
        <p className="sr-only">{t("loyalty.percentOfWay", { percent: Math.round(percent), tier: tier.next.name })}</p>
        <div
          className="h-2 overflow-hidden rounded-full bg-sa-border"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(percent)}
          aria-label={t("loyalty.progressToward", { tier: tier.next.name })}
        >
          <div className="h-full bg-terra" style={{ width: `${percent}%` }} />
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 text-caption text-sa-secondary">
          <span>{t("loyalty.eligibleSpend")}</span>
          <span>{tier.next.name}</span>
        </div>
      </div>
    </div>
  );
}

export { MembershipTiers };

/** Server L5 tier snapshot. Remaining spend is never derived here. */
export function RewardsTierSection({
  wallet,
  hideCurrentName = false,
}: {
  wallet: LoyaltyWalletView;
  hideCurrentName?: boolean;
}) {
  const marketCurrency = useMarketCurrency();
  const t = useShopCopy();
  if (!hasLoyaltyTier(wallet) || !wallet.tier) return null;
  const tier = wallet.tier;
  const currency = wallet.currencyCode ?? marketCurrency;
  const showCurrent = Boolean(tier.current) && !hideCurrentName;

  return (
    <section
      className="mt-5 min-w-0 rounded-lg border border-sa-border bg-section-soft px-4 py-4 sm:px-5"
      aria-labelledby="rewards-tier-heading"
    >
      <div className="flex items-start justify-between gap-4">
        {showCurrent ? (
          <div className="min-w-0">
            <h3
              id="rewards-tier-heading"
              className="text-caption font-bold uppercase tracking-[0.12em] text-sa-muted"
            >
              {t("loyalty.currentTier")}
            </h3>
            <p className="mt-1 break-words text-title-lg font-semibold leading-tight text-sa-primary">
              {tier.current?.name}
            </p>
          </div>
        ) : (
          <h3 id="rewards-tier-heading" className="sr-only">
            {t("loyalty.rewardsTier")}
          </h3>
        )}
        {tier.next ? (
          <div className="min-w-0 text-end">
            <p className="text-caption font-bold uppercase tracking-[0.12em] text-sa-muted">
              {t("loyalty.nextTier")}
            </p>
            <p className="mt-1 break-words text-body-lg font-semibold text-sa-primary">
              {tier.next.name}
            </p>
          </div>
        ) : null}
      </div>
      <TierProgress tier={tier} currency={currency} />
      {tier.qualifyingSpend != null ? (
        <p className="mt-4 break-words text-label leading-relaxed text-sa-secondary">
          {t("loyalty.spendSoFar")}{" "}
          <span
            className="font-semibold text-sa-primary tabular-nums"
            dir="ltr"
          >
            {formatMoney(tier.qualifyingSpend, currency)}
          </span>
        </p>
      ) : null}
      {tier.qualificationWindowDays != null &&
      tier.qualificationWindowDays > 0 ? (
        <p className="mt-1 break-words text-label leading-relaxed text-sa-secondary">
          {t("loyalty.qualification", { window: windowCopy(tier.qualificationWindowDays, t) })}
        </p>
      ) : null}
    </section>
  );
}

export function RewardsTierHistory({
  rows,
  pending = false,
  error = false,
  onRetry,
}: {
  rows: LoyaltyTierHistoryView[];
  pending?: boolean;
  error?: boolean;
  onRetry?: () => void;
}) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  if (pending) {
    return (
      <section aria-labelledby="tier-history-heading">
        <h2
          id="tier-history-heading"
          className="text-body-lg font-semibold text-sa-primary sm:text-title-sm"
        >
          {t("loyalty.tierHistory")}
        </h2>
        <p className="mt-4 text-label text-sa-secondary" role="status">
          {t("loyalty.tierHistoryLoading")}
        </p>
      </section>
    );
  }
  if (error) {
    return (
      <section aria-labelledby="tier-history-heading">
        <h2
          id="tier-history-heading"
          className="text-body-lg font-semibold text-sa-primary sm:text-title-sm"
        >
          {t("loyalty.tierHistory")}
        </h2>
        <div className="mt-4 rounded-lg border border-sa-border bg-section-soft px-5 py-8">
          <p className="text-body-sm text-sa-primary">
            {t("loyalty.loadFailed")}
          </p>
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className={`${tapArea} mt-4 text-caption font-semibold text-terra hover:underline`}
            >
              {t("tryAgain")}
            </button>
          ) : null}
        </div>
      </section>
    );
  }
  if (rows.length === 0) return null;
  return (
    <section aria-labelledby="tier-history-heading">
      <h2
        id="tier-history-heading"
        className="text-body-lg font-semibold text-sa-primary sm:text-title-sm"
      >
        {t("loyalty.tierHistory")}
      </h2>
      <ul className="mt-4 divide-y divide-sa-border rounded-lg border border-sa-border">
        {rows.map((row) => (
          <li key={row.id} className="min-w-0 px-4 py-4">
            {row.tierName ? (
              <p className="break-words text-label font-medium text-sa-primary">
                {row.tierName}
              </p>
            ) : null}
            <p className="mt-0.5 break-words text-caption text-sa-secondary">
              {knownText(t, "loyalty.text.", row.label)}
            </p>
            {rewardsDate(row.occurredAt, locale, timeZone) ? (
              <p className="mt-1 text-caption text-sa-muted">
                {rewardsDate(row.occurredAt, locale, timeZone)}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
