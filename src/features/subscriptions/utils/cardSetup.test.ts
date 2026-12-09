import { beforeEach, describe, expect, it, vi } from "vitest";

const apiGet = vi.hoisted(() => vi.fn());
const apiDelete = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiDelete: (...args: unknown[]) => apiDelete(...args),
}));

import { listPaymentInstruments, removePaymentInstrument } from "../api/paymentInstrument.api";
import {
  buildSetupSessionBody,
  classifySetupConfirmation,
  publishableKeyOf,
  needsNoCardForm,
  websiteCanCollectPayment,
  websiteSupportsProvider,
} from "./cardSetup";

describe("saved-card setup", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiDelete.mockReset();
  });

  it("builds the card setup body only with the recurring-use consent", () => {
    const body = buildSetupSessionBody({
      zoneCode: "UAE",
      consentTextVersion: "s6b4-e765649c",
      consentTextHash: "h".repeat(64),
      recurringUseAccepted: true,
    });
    expect(body).toEqual({
      zoneCode: "UAE",
      recurringUseAccepted: true,
      consentTextVersion: "s6b4-e765649c",
      consentTextHash: "h".repeat(64),
    });
    expect(buildSetupSessionBody({ ...body!, consentTextHash: " " })).toBeNull();
    expect(buildSetupSessionBody({ ...body!, recurringUseAccepted: false })).toBeNull();
  });

  it("reads and removes saved cards for the market", async () => {
    apiGet.mockResolvedValue({ items: [{ id: "inst-1", status: "ACTIVE" }] });
    await expect(listPaymentInstruments("UAE")).resolves.toEqual([{ id: "inst-1", status: "ACTIVE" }]);
    expect(apiGet).toHaveBeenCalledWith("/storefront/payment-instruments?zoneCode=UAE");

    apiGet.mockResolvedValue({});
    await expect(listPaymentInstruments("UAE")).rejects.toMatchObject({ code: "UNEXPECTED_RESPONSE" });

    apiDelete.mockResolvedValue({});
    await removePaymentInstrument("inst-1", "UAE");
    expect(apiDelete).toHaveBeenCalledWith("/storefront/payment-instruments/inst-1?zoneCode=UAE");
  });

  it("uses the backend's publishable key as given, test or live", () => {
    expect(publishableKeyOf("pk_test_uae")).toBe("pk_test_uae");
    expect(publishableKeyOf("pk_live_uae")).toBe("pk_live_uae");
    expect(publishableKeyOf("  ")).toBeNull();
    expect(publishableKeyOf(null)).toBeNull();
  });

  it("knows which providers have a card form on this website", () => {
    expect(websiteSupportsProvider("stripe")).toBe(true);
    expect(websiteSupportsProvider("STRIPE")).toBe(true);
    expect(websiteSupportsProvider("paymob")).toBe(false);
    expect(websiteSupportsProvider("")).toBe(false);
    expect(websiteSupportsProvider(null)).toBe(false);
  });

  it("takes a payment with no card form when the provider confirms on the server", () => {
    expect(websiteCanCollectPayment({ providerCode: "smoke_payment", customerPaymentStep: "NONE" })).toBe(true);
    expect(needsNoCardForm({ customerPaymentStep: "NONE" })).toBe(true);
    // A card-form provider still needs a card form this website has.
    expect(websiteCanCollectPayment({ providerCode: "stripe", customerPaymentStep: "CARD_FORM" })).toBe(true);
    expect(websiteCanCollectPayment({ providerCode: "paymob", customerPaymentStep: "CARD_FORM" })).toBe(false);
    expect(websiteCanCollectPayment({ providerCode: "paymob" })).toBe(false);
    expect(needsNoCardForm({ customerPaymentStep: "CARD_FORM" })).toBe(false);
    expect(websiteCanCollectPayment(null)).toBe(false);
  });

  it("classifies confirmation, authentication, and webhook-pending results", () => {
    expect(classifySetupConfirmation({ error: { type: "validation_error" } })).toBe("validation_error");
    expect(classifySetupConfirmation({ error: { type: "card_error", code: "card_declined" } })).toBe("declined");
    expect(
      classifySetupConfirmation({ error: { code: "setup_intent_authentication_failure" } }),
    ).toBe("authentication_required");
    expect(classifySetupConfirmation({ setupIntent: { status: "requires_action" } })).toBe("authentication_required");
    expect(classifySetupConfirmation({ setupIntent: { status: "processing" } })).toBe("processing");
    expect(classifySetupConfirmation({ setupIntent: { status: "succeeded" } })).toBe("webhook_pending");
  });
});
