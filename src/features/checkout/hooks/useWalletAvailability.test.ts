import { afterEach, describe, expect, it, vi } from "vitest";
import {
  applePayAvailable,
  googlePayAvailable,
  resetWalletAvailabilityForTests,
} from "./useWalletAvailability";
import { paymentGroups } from "../utils/paymentOptions";
import type { PaymentMethodOption } from "../types/checkout";

const stripe = {
  zonePaymentMethodId: "zpm-stripe",
  paymentMethodId: "pm-stripe",
  providerCode: "stripe",
  methodCode: "card",
  methodType: "CARD",
  displayName: "Card",
  isDefault: false,
  requiresRedirect: false,
} as unknown as PaymentMethodOption;

const keys = (wallets: { apple: boolean; google: boolean }) =>
  paymentGroups([stripe], { state: "idle" }, "en", { state: "idle" }, (key) => key, wallets)
    .flatMap((group) => group.rows)
    .map((row) => row.key);

// QA-57: Apple Pay and Google Pay were listed on devices that cannot pay with them, and picking one
// showed "Loading secure card form…" for good.
describe("wallets are listed only where the device can pay with them", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetWalletAvailabilityForTests();
  });

  it("lists neither wallet when the device has neither", () => {
    expect(keys({ apple: false, google: false })).toEqual(["card@stripe"]);
  });

  it("lists each wallet the device has", () => {
    expect(keys({ apple: true, google: false })).toEqual(["card@stripe", "apple_pay@stripe"]);
    expect(keys({ apple: false, google: true })).toEqual(["card@stripe", "google_pay@stripe"]);
  });

  it("Apple Pay: only Safari's own yes counts", () => {
    expect(applePayAvailable()).toBe(false);
    vi.stubGlobal("ApplePaySession", { canMakePayments: () => true });
    expect(applePayAvailable()).toBe(true);
    vi.stubGlobal("ApplePaySession", { canMakePayments: () => false });
    expect(applePayAvailable()).toBe(false);
  });

  it("Google Pay: no answer in time is a no", async () => {
    vi.stubGlobal("google", {
      payments: { api: { PaymentsClient: class { isReadyToPay = () => new Promise(() => undefined); } } },
    });
    await expect(googlePayAvailable(20)).resolves.toBe(false);
  });

  it("Google Pay: yes only with a card already in Google Pay", async () => {
    vi.stubGlobal("google", {
      payments: {
        api: {
          PaymentsClient: class {
            isReadyToPay = () => Promise.resolve({ result: true, paymentMethodPresent: true });
          },
        },
      },
    });
    await expect(googlePayAvailable(500)).resolves.toBe(true);
  });
});
