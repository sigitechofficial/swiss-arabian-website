"use client";

import { useCallback } from "react";
import { useApiQuery } from "@/lib/api/queryHooks";
import { brandLinkEnabled } from "@/lib/brand/features";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUiStore } from "@/stores/useUiStore";
import { useEmployeeBenefitsAccount } from "@/features/employeeBenefits/hooks/useEmployeeBenefitsAccount";
import { useSubscriptionAccountLinkVisible } from "@/features/subscriptions/hooks/useSubscriptionContext";
import { fetchLoyaltyWallet } from "@/features/loyalty/api/loyalty.service";
import { loyaltyKeys } from "@/features/loyalty/api/loyalty.keys";
import { hasHistoricalRewards, hasRewardsFigures, type LoyaltyWalletView } from "@/features/loyalty/types/loyalty";

/** The account pages that belong to the rewards programme. */
const REWARDS_PAGES = ["/account/rewards", "/account/membership"];

/**
 * Rewards is worth a link while the market runs it, or while the shopper still has a balance, tier
 * or history to look at there (the Rewards page shows those even when the market has stopped).
 * Unknown yet: no link, so a tab never appears and then vanishes; a failed check keeps the link.
 */
export function rewardsLinkVisible(wallet: { data?: LoyaltyWalletView; isError: boolean }): boolean {
  if (wallet.isError) return true;
  if (!wallet.data) return false;
  return (
    wallet.data.availability === "ACTIVE" || hasHistoricalRewards(wallet.data) || hasRewardsFigures(wallet.data)
  );
}

/** The market's rewards wallet (same query, and cache, as the Rewards page). */
function useRewardsLinkVisible(): boolean {
  const zoneCode = useUiStore((s) => s.catalogContext?.zoneCode?.trim() || null);
  const currencyCode = useUiStore((s) => s.catalogContext?.currencyCode?.trim() || null);
  const customerId = useAuthStore((s) => s.user?.id ?? "");
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const enabled = brandLinkEnabled("/account/rewards") && isAuthenticated && Boolean(customerId) && zoneCode != null;
  const wallet = useApiQuery(
    loyaltyKeys.wallet(customerId, zoneCode ?? "", currencyCode ?? ""),
    () => fetchLoyaltyWallet({ zoneCode: zoneCode ?? "", currencyCode }),
    { enabled },
  );
  return enabled && rewardsLinkVisible(wallet);
}

/**
 * Which account pages get a link (tabs, dashboard tiles): one rule for both. A page shows when the
 * brand has it on, and, for pages only some shoppers have, when this shopper has it: Employee
 * Benefits for staff, Subscriptions while the market sells them (or the shopper has one), Rewards
 * where the programme runs.
 */
export function useAccountLinkVisible(): (href: string) => boolean {
  const { isEmployee } = useEmployeeBenefitsAccount();
  const subscriptionsLinked = useSubscriptionAccountLinkVisible();
  const rewardsLinked = useRewardsLinkVisible();
  return useCallback(
    (href: string) =>
      brandLinkEnabled(href) &&
      (href !== "/account/employee-benefits" || isEmployee) &&
      (href !== "/account/subscription" || subscriptionsLinked) &&
      (!REWARDS_PAGES.includes(href) || rewardsLinked),
    [isEmployee, subscriptionsLinked, rewardsLinked],
  );
}
