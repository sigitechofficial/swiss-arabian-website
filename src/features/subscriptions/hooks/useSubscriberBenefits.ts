"use client";

import { useApiQuery } from "@/lib/api/queryHooks";
import { brandFeatureEnabled } from "@/lib/brand/features";
import { useAuthStore } from "@/stores/useAuthStore";

import { getMySubscriberBenefits } from "../api/subscription.api";
import { subscriptionKeys } from "../api/subscription.keys";
import type { SubscriberBenefitsView } from "../types/subscription.types";
import { useSubscriptionMarket } from "./useSubscriptionContext";

export type SubscriberBenefitsState =
  /** Not signed in, no subscriptions in this build, or no market here: not a subscriber. */
  | { status: "none" }
  | { status: "pending" }
  | { status: "error"; error: unknown; retry: () => void }
  | { status: "ready"; view: SubscriberBenefitsView };

/**
 * The signed-in shopper's subscriber status in this market and its benefits (account page,
 * bag, checkout). Guests and builds without subscriptions are never subscribers here.
 */
export function useSubscriberBenefits(): SubscriberBenefitsState {
  const shipped = brandFeatureEnabled("subscriptions");
  const authed = useAuthStore((state) => state.isAuthenticated);
  const market = useSubscriptionMarket();
  const zoneCode = market.status === "ready" ? market.market.zoneCode : "";
  const enabled = shipped && authed && Boolean(zoneCode);
  const query = useApiQuery(subscriptionKeys.benefits(zoneCode), () => getMySubscriberBenefits(zoneCode), {
    enabled,
    staleTime: 60_000,
  });
  if (!shipped || !authed || market.status === "unavailable") return { status: "none" };
  if (market.status === "pending") return { status: "pending" };
  if (query.isError) return { status: "error", error: query.error, retry: () => void query.refetch() };
  if (!query.data) return { status: "pending" };
  return { status: "ready", view: query.data };
}

/** True once known to be a subscriber in this market. */
export function isSubscriberNow(state: SubscriberBenefitsState): boolean {
  return state.status === "ready" && state.view.subscriber.isSubscriber;
}
