import type { MessageKey } from "@/lib/i18n/messages";
import type { MarketPolicies, PolicyType } from "./api/sitePages.service";

/** The policy pages shoppers look for, in this order, with their names (Contact is the Help link). */
export const SHOPPER_POLICIES = [
  ["SHIPPING", "checkout.frame.policy.SHIPPING"],
  ["REFUND", "checkout.frame.policy.REFUND"],
  ["EXCHANGE", "checkout.frame.policy.EXCHANGE"],
  ["PRIVACY", "checkout.frame.policy.PRIVACY"],
  ["TERMS", "checkout.frame.policy.TERMS"],
] as const satisfies ReadonlyArray<readonly [PolicyType, MessageKey]>;

export type PolicyLink = { type: PolicyType; href: string; label: MessageKey };

/**
 * The market's published page for each of `types` (UAE-G457), in that order; a type the market
 * does not publish is left out, never linked to an assumed path.
 */
export function policyLinkList(policies: MarketPolicies, types?: readonly PolicyType[]): PolicyLink[] {
  return SHOPPER_POLICIES.flatMap(([type, label]) => {
    if (types && !types.includes(type)) return [];
    const href = policies[type];
    return href ? [{ type, href, label }] : [];
  });
}
