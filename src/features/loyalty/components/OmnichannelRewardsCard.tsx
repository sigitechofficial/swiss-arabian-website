"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useOmnichannelCopy } from "./useOmnichannelCopy";
import type { ReactNode } from "react";
import {
  formatPointQuantity,
  type OmnichannelLoyaltyView,
} from "../types/omnichannel";
import { rewardsDate } from "../utils/loyaltyDates";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { tapArea } from "@/styles/tapArea";

export type OmnichannelRefreshControl = {
  visible: boolean;
  busy: boolean;
  disabled: boolean;
  message: string | null;
  onRefresh: () => void;
};

function RefreshControl({
  control,
}: {
  control: OmnichannelRefreshControl | null;
}) {
  const omni = useOmnichannelCopy();
  if (!control?.visible) return null;
  return (
    <div className="mt-4 flex min-w-0 flex-col items-start gap-2">
      <button
        type="button"
        onClick={control.onRefresh}
        disabled={control.disabled}
        aria-busy={control.busy}
        aria-label={
          control.busy ? omni.refreshing : omni.refresh
        }
        className={`${tapArea} text-caption font-semibold text-terra hover:underline disabled:cursor-not-allowed disabled:opacity-60 disabled:no-underline`}
      >
        {control.busy ? omni.refreshing : omni.refresh}
      </button>
      {control.message ? (
        <p
          className="text-label leading-relaxed text-sa-secondary"
          role="status"
        >
          {control.message}
        </p>
      ) : null}
    </div>
  );
}

function CardShell({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-sa-border bg-page px-5 py-6 sm:px-7 sm:py-7">
      {children}
    </div>
  );
}

function lastKnownBalance(omnichannel: OmnichannelLoyaltyView): boolean {
  return (
    omnichannel.sync.source === "LAST_KNOWN_GOOD" ||
    omnichannel.sync.isFresh === false
  );
}

function LinkedBalance({
  omnichannel,
  refresh,
}: {
  omnichannel: OmnichannelLoyaltyView;
  refresh: OmnichannelRefreshControl | null;
}) {
  const omni = useOmnichannelCopy();
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const active = omnichannel.balance?.activePoints ?? "";
  const known = lastKnownBalance(omnichannel);
  const stale = omnichannel.sync.isFresh === false;
  const syncedAt = rewardsDate(omnichannel.sync.lastSuccessfulSyncAt ?? omnichannel.sync.fetchedAt, locale, timeZone);

  return (
    <section aria-labelledby="store-rewards-heading">
      <p className="text-caption font-bold uppercase tracking-[0.12em] text-sa-muted">
        {omni.eyebrow}
      </p>
      <p
        className="mt-3 font-sans text-display font-medium leading-none tracking-[-0.03em] text-sa-primary tabular-nums sm:text-[48px]"
        aria-label={t("loyalty.storePointsAria", { points: formatPointQuantity(active) })}
      >
        {formatPointQuantity(active)}
      </p>
      <h2
        id="store-rewards-heading"
        className="mt-2 text-caption font-semibold uppercase tracking-[0.12em] text-sa-muted"
      >
        {known ? omni.lastKnownHeading : t("loyalty.activePoints")}
      </h2>
      <p className="mt-3 text-label leading-relaxed text-sa-secondary">
        {known ? omni.lastKnownHint : omni.linkedHint}
      </p>
      {stale ? (
        <p
          className="mt-2 text-label leading-relaxed text-sa-secondary"
          role="status"
        >
          {syncedAt
            ? `${omni.lastSynced} ${syncedAt}`
            : omni.stale}
        </p>
      ) : null}
      <RefreshControl control={refresh} />
    </section>
  );
}

/** Customer-safe D365 omnichannel status. Never a redemption control. */
export function OmnichannelRewardsCard({
  omnichannel,
  refresh = null,
}: {
  omnichannel: OmnichannelLoyaltyView | null | undefined;
  refresh?: OmnichannelRefreshControl | null;
}) {
  const omni = useOmnichannelCopy();
  if (!omnichannel) return null;

  if (omnichannel.status === "LINKED" && omnichannel.balance?.activePoints) {
    return (
      <CardShell>
        <LinkedBalance omnichannel={omnichannel} refresh={refresh} />
      </CardShell>
    );
  }

  if (omnichannel.status === "LINKED") {
    return (
      <CardShell>
        <p className="text-caption font-bold uppercase tracking-[0.12em] text-sa-muted">
          {omni.eyebrow}
        </p>
        <p
          className="mt-3 max-w-[520px] text-body-sm leading-relaxed text-sa-secondary"
          role="status"
        >
          {omni.balanceUnavailable}
        </p>
        <RefreshControl control={refresh} />
      </CardShell>
    );
  }

  if (omnichannel.status === "NOT_ENROLLED") {
    return (
      <CardShell>
        <p className="text-caption font-bold uppercase tracking-[0.12em] text-sa-muted">
          {omni.eyebrow}
        </p>
        <p className="mt-3 max-w-[520px] text-body-sm leading-relaxed text-sa-primary">
          {omni.notEnrolled}
        </p>
        <RefreshControl control={refresh} />
      </CardShell>
    );
  }

  if (omnichannel.status === "ACTION_REQUIRED") {
    return (
      <CardShell>
        <p className="text-caption font-bold uppercase tracking-[0.12em] text-sa-muted">
          {omni.eyebrow}
        </p>
        <p className="mt-3 max-w-[520px] text-body-sm leading-relaxed text-sa-primary">
          {omni.actionRequired}
        </p>
        <LocaleLink
          href="/faq#contact"
          className={`${tapArea} mt-4 inline-flex text-caption font-semibold text-terra hover:underline`}
        >
          {omni.contact}
        </LocaleLink>
        <RefreshControl control={refresh} />
      </CardShell>
    );
  }

  return (
    <CardShell>
      <p className="text-caption font-bold uppercase tracking-[0.12em] text-sa-muted">
        {omni.eyebrow}
      </p>
      <p
        className="mt-3 max-w-[520px] text-body-sm leading-relaxed text-sa-secondary"
        role="status"
      >
        {omni.unavailable}
      </p>
      <RefreshControl control={refresh} />
    </CardShell>
  );
}
