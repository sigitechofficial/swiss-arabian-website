import { useUiStore } from "@/stores/useUiStore";

import type { StorefrontSubscriptionSettings } from "../types/subscription.types";

/** The address's market as MarketProvider confirms it (what subscription calls use). */
export function confirmTestMarket(zoneCode = "UAE", extra: { brandCode?: string } = {}) {
  useUiStore.getState().confirmMarket(zoneCode, {
    zoneCode,
    countryCode: "AE",
    currencyCode: "AED",
    zoneId: `zone-${zoneCode}`,
    brandCode: extra.brandCode ?? "SWISS_ARABIAN",
  });
}

export function resetTestMarket() {
  useUiStore.getState().selectMarket(null, null);
}

export function testSubscriptionSettings(
  overrides: Partial<StorefrontSubscriptionSettings> = {},
): StorefrontSubscriptionSettings {
  return { enabled: true, programName: "Scent Club", termMonths: 12, queueLimit: 12, ...overrides };
}

/** Every management flag off; tests switch on what they need. */
export function noActions() {
  return {
    canPause: false,
    canResume: false,
    canSkip: false,
    canCancel: false,
    canReplacePaymentMethod: false,
    canEditQueue: false,
    canChangeMode: false,
    canRetryPayment: false,
    canAuthenticatePayment: false,
    canContinueCheckout: false,
  };
}
