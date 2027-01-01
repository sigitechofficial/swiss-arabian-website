"use client";

import { accountPageHeading } from "@/styles/accountChrome";
import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { PageLoading } from "@/components/ui/PageLoading";
import { accountContainer } from "@/features/account/constants/accountLayout";
import { AccountBreadcrumb } from "@/features/account/components/AccountBreadcrumb";
import { AccountPageShell } from "@/features/account/components/AccountPageShell";
import { formatMoney } from "@/lib/format/money";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { DATE_OF_BIRTH_ID } from "@/features/account/components/AccountDateOfBirthRow";
import { useLoyaltyAccount } from "../hooks/useLoyaltyAccount";
import { useOmnichannelRefresh } from "../hooks/useOmnichannelRefresh";
import {
  formatPoints,
  hasHistoricalRewards,
  hasRewardsFigures,
  isEmptyRewardsWallet,
  type LoyaltyWalletView,
} from "../types/loyalty";
import { useOmnichannelCopy } from "./useOmnichannelCopy";
import { wordingText } from "@/lib/i18n/wording";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { OmnichannelRewardsCard } from "./OmnichannelRewardsCard";
import { RewardsActivitySections } from "./RewardsActivitySections";
import {
  MembershipTiers,
  RewardsTierHistory,
  RewardsTierSection,
} from "./RewardsTierSection";
import { tapArea } from "@/styles/tapArea";

/**
 * UAE-G659: the market's birthday bonus with its real points, shown only while the market pays
 * it; asks for the date of birth when none is on file.
 */
function BirthdayBonusNote({ wallet }: { wallet: LoyaltyWalletView }) {
  const t = useShopCopy();
  const bonus = wallet.birthdayBonus;
  if (!bonus) return null;
  return (
    <div className="mt-4 min-w-0 border-t border-[var(--line)] pt-4" data-testid="rewards-birthday-bonus">
      <p className="text-caption font-bold uppercase tracking-[0.12em] text-sa-muted">
        {t("loyalty.birthdayBonus")}
      </p>
      <p className="mt-1 text-body-sm text-sa-primary">
        {t("loyalty.birthdayBonusText", { points: formatPoints(bonus.points) })}
      </p>
      {bonus.dateOfBirthOnFile ? null : (
        <LocaleLink
          href={`/account/profile#${DATE_OF_BIRTH_ID}`}
          className={`${tapArea} mt-2 inline-block text-caption font-semibold text-terra hover:underline`}
        >
          {t("loyalty.birthdayBonusAddDate")}
        </LocaleLink>
      )}
    </div>
  );
}

function RewardsSummary({ wallet }: { wallet: LoyaltyWalletView }) {
  const marketCurrency = useMarketCurrency();
  const omni = useOmnichannelCopy();
  const t = useShopCopy();
  const currency = wallet.currencyCode ?? marketCurrency;
  if (isEmptyRewardsWallet(wallet) && !wallet.tier?.current) {
    return (
      <section aria-labelledby="rewards-balance-heading">
        <p className="text-caption font-bold uppercase tracking-[0.12em] text-sa-muted">
          {omni.onlineEyebrow}
        </p>
        <p className="mt-3 font-sans text-display font-medium leading-none tracking-[-0.03em] text-sa-primary tabular-nums sm:text-[48px]">
          0
        </p>
        <h2
          id="rewards-balance-heading"
          className="mt-2 text-caption font-semibold uppercase tracking-[0.12em] text-sa-muted"
        >
          {t("loyalty.availablePoints")}
        </h2>
        <p className="mt-4 max-w-[420px] text-label leading-relaxed text-sa-secondary">
          {t("loyalty.startEarning")}
        </p>
        <BirthdayBonusNote wallet={wallet} />
      </section>
    );
  }

  return (
    <section aria-labelledby="rewards-balance-heading">
      <p className="text-caption font-bold uppercase tracking-[0.12em] text-sa-muted">
        {omni.onlineEyebrow}
      </p>
      <p className="mt-3 font-sans text-display font-medium leading-none tracking-[-0.03em] text-sa-primary tabular-nums sm:text-[48px]">
        {formatPoints(wallet.availablePoints)}
      </p>
      <h2
        id="rewards-balance-heading"
        className="mt-2 text-caption font-semibold uppercase tracking-[0.12em] text-sa-muted"
      >
        {t("loyalty.availablePoints")}
      </h2>
      {wallet.availableValue != null ? (
        <p className="mt-3 text-body-sm text-sa-primary">
          {t("loyalty.worth")}{" "}
          <span dir="ltr">{formatMoney(wallet.availableValue, currency)}</span>
        </p>
      ) : null}
      {wallet.tier?.steps.length ? null : (
        <RewardsTierSection wallet={wallet} />
      )}
      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-caption font-bold uppercase tracking-[0.12em] text-sa-muted">
            {t("loyalty.pending")}
          </dt>
          <dd className="mt-1 break-words text-body-sm font-semibold text-sa-primary tabular-nums">
            {t("loyalty.points", { points: formatPoints(wallet.pendingPoints) })}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-caption font-bold uppercase tracking-[0.12em] text-sa-muted">
            {t("loyalty.reserved")}
          </dt>
          <dd className="mt-1 break-words text-body-sm font-semibold text-sa-primary tabular-nums">
            {t("loyalty.points", { points: formatPoints(wallet.reservedPoints) })}
          </dd>
        </div>
      </dl>
      {wallet.debtPoints > 0 ? (
        <div className="mt-4 min-w-0 border-t border-[var(--line)] pt-4">
          <p className="text-caption font-bold uppercase tracking-[0.12em] text-sa-muted">
            {t("loyalty.adjustment")}
          </p>
          <p className="mt-1 break-words text-body-sm font-semibold text-sa-primary tabular-nums">
            {t("loyalty.points", { points: formatPoints(wallet.debtPoints) })}
          </p>
          <p className="mt-2 text-label leading-relaxed text-sa-secondary">
            {wallet.debtLabel ? wordingText(t, wallet.debtLabel) : t("loyalty.text.debt")}
          </p>
        </div>
      ) : null}
      <BirthdayBonusNote wallet={wallet} />
    </section>
  );
}

/** Signed-in rewards account for the current Market wallet. */
export function RewardsAccountView() {
  const {
    wallet,
    transactions,
    activity,
    market,
    tierHistory,
    bootstrapped,
    isAuthenticated,
    zoneCode,
  } = useLoyaltyAccount();
  const t = useShopCopy();

  const omnichannel = wallet.data?.omnichannel ?? null;
  const refresh = useOmnichannelRefresh({
    omnichannel,
    market,
    activityLoaded: omnichannel != null && !transactions.isError,
    lastTransactionImportSuccessAt: activity.lastTransactionImportSuccessAt,
    refetchWallet: async () => (await wallet.refetch()).data,
    refetchTransactions: async () => (await transactions.refetch()).data,
  });
  const refreshControl = {
    visible: refresh.visible,
    busy: refresh.busy,
    disabled: refresh.disabled,
    message: refresh.message,
    onRefresh: () => void refresh.refresh(),
  };
  const activityBlock = (
    <RewardsActivitySections
      key={zoneCode ?? ""}
      page={activity}
      market={market}
      pending={transactions.isLoading}
      error={transactions.isError}
      showStore={
        !transactions.isError &&
        (omnichannel != null || activity.externalActivity.length > 0)
      }
      onRetry={() => void transactions.refetch()}
    />
  );

  let body;
  if (!bootstrapped || !isAuthenticated) {
    body = (
      <PageLoading labelKey={!bootstrapped ? "session" : "redirecting"} />
    );
  } else if (!zoneCode || wallet.isPending) {
    body = <PageLoading shape="list" label={t("loyalty.loading")} />;
  } else if (wallet.isError || !wallet.data) {
    body = (
      <div className="rounded-[8px] bg-white shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)] px-6 py-8">
        <p className="text-body-sm text-sa-primary">
          {t("loyalty.loadFailed")}
        </p>
        <button
          type="button"
          onClick={() => void wallet.refetch()}
          className={`${tapArea} mt-4 text-caption font-semibold text-terra hover:underline`}
        >
          {t("tryAgain")}
        </button>
      </div>
    );
  } else if (wallet.data.availability === "DISABLED") {
    const historyVisible =
      hasHistoricalRewards(wallet.data) ||
      hasRewardsFigures(wallet.data) ||
      activity.platformActivity.length > 0 ||
      activity.externalActivity.length > 0 ||
      transactions.isPending ||
      omnichannel != null;
    body = historyVisible ? (
      <div className="flex flex-col gap-10">
        {wallet.data.hasServerWallet ? (
          <div className="flex flex-col gap-6">
            <MembershipTiers wallet={wallet.data} />
            <div className="rounded-[8px] bg-white shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)] px-5 py-5 sm:px-6">
              <RewardsSummary wallet={wallet.data} />
              {wallet.data.unavailableMessage ? (
                <p className="mt-5 max-w-[520px] text-label leading-relaxed text-sa-secondary">
                  {wordingText(t, wallet.data.unavailableMessage)}
                </p>
              ) : null}
            </div>
          </div>
        ) : wallet.data.unavailableMessage ? (
          <p className="max-w-[520px] text-label leading-relaxed text-sa-secondary">
            {wordingText(t, wallet.data.unavailableMessage)}
          </p>
        ) : null}
        <OmnichannelRewardsCard
          omnichannel={omnichannel}
          refresh={refreshControl}
        />
        {activityBlock}
        <RewardsTierHistory
          rows={tierHistory.data ?? []}
          pending={tierHistory.isPending}
          error={tierHistory.isError}
          onRetry={() => void tierHistory.refetch()}
        />
      </div>
    ) : (
      <div className="flex flex-col gap-10">
        <div className="rounded-[8px] bg-white shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)] px-6 py-8">
          <p className="max-w-[520px] text-body-sm leading-relaxed text-sa-primary">
            {wallet.data.unavailableMessage ? wordingText(t, wallet.data.unavailableMessage) : null}
          </p>
        </div>
        <OmnichannelRewardsCard
          omnichannel={omnichannel}
          refresh={refreshControl}
        />
      </div>
    );
  } else {
    body = (
      <div className="flex flex-col gap-10">
        <div className="flex flex-col gap-6">
          <MembershipTiers wallet={wallet.data} />
          <div className="rounded-[8px] bg-white shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)] px-5 py-5 sm:px-6">
            <RewardsSummary wallet={wallet.data} />
          </div>
        </div>
        <OmnichannelRewardsCard
          omnichannel={omnichannel}
          refresh={refreshControl}
        />
        {activityBlock}
        <RewardsTierHistory
          rows={tierHistory.data ?? []}
          pending={tierHistory.isPending}
          error={tierHistory.isError}
          onRetry={() => void tierHistory.refetch()}
        />
      </div>
    );
  }

  return (
    <AccountPageShell>
      <AccountBreadcrumb label={t("account.tab.rewards")} />
      <div className={`${accountContainer} pb-2 pt-7 sm:pt-8`}>
        {/* The tab's own name (owner, 2027-01-01: page titles match the tabs). */}
        <h1 className={accountPageHeading}>
          {t("account.tab.rewards")}
        </h1>
      </div>
      <div className={`${accountContainer} pb-16 pt-4`}>{body}</div>
    </AccountPageShell>
  );
}
