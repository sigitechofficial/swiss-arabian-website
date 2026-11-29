"use client";

import { LandingPlans } from "@/features/home/components/landing/LandingPlans";
import { toLandingPlanCards } from "@/features/cms/components/sections/CmsSubscriptionPlans";
import { subscriptionKeys } from "@/features/subscriptions/api/subscription.keys";
import { listSubscriptionPlans } from "@/features/subscriptions/api/subscription.api";
import { useSubscriptionSettings } from "@/features/subscriptions/hooks/useSubscriptionContext";
import { useApiQuery } from "@/lib/api/queryHooks";
import { brandFeatureEnabled } from "@/lib/brand/features";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

/**
 * Live plans on the built-in home page: only when this build carries the
 * subscription storefront and the market's subscription setting is on.
 */
export function HomeLivePlans() {
  const t = useShopCopy();
  const shipped = brandFeatureEnabled("subscriptions");
  const settings = useSubscriptionSettings({ enabled: shipped });
  const open = shipped && settings.status === "ready" && settings.settings.enabled;
  const zoneCode = settings.status === "ready" ? settings.market.zoneCode : "";
  const plans = useApiQuery(subscriptionKeys.plans(zoneCode), () => listSubscriptionPlans(zoneCode), {
    enabled: open,
  });
  if (!open || !plans.isSuccess || plans.data.length === 0) return null;
  return <LandingPlans plans={toLandingPlanCards(plans.data, t)} editorialPricingOnly={false} />;
}
