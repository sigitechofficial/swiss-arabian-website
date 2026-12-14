import { describe, expect, it, vi } from "vitest";
import {
  gatewayReturnUrl,
  goToGatewayPage,
  readGatewayReturn,
  withoutGatewayReturn,
} from "./gatewayPage";
import { gatewayPaymentPage } from "./subscriptionCheckout";
import { usesGatewayPage, websiteCanCollectPayment } from "./cardSetup";

/** D170: gateways that take a step on their own page, and the way back to this website. */
describe("gateway page", () => {
  it("comes back to the same page, with one marker (an earlier one and the hash replaced)", () => {
    const url = gatewayReturnUrl(
      "checkout",
      {},
      "https://www.swiss.test/ae/en/subscriptions/oud/checkout?sub=s1&gatewayReturn=card&gatewayCard=x#pay",
    );
    expect(url).toBe("https://www.swiss.test/ae/en/subscriptions/oud/checkout?sub=s1&gatewayReturn=checkout");
    expect(readGatewayReturn(new URL(url).search)).toEqual({ kind: "checkout", cardId: null });
    expect(withoutGatewayReturn(url)).toBe("https://www.swiss.test/ae/en/subscriptions/oud/checkout?sub=s1");
  });

  it("ignores an unknown marker", () => {
    expect(readGatewayReturn("?gatewayReturn=elsewhere")).toBeNull();
    expect(readGatewayReturn("")).toBeNull();
  });

  it("follows only an absolute HTTPS gateway page", () => {
    const assign = vi.fn();
    expect(goToGatewayPage("https://accept.gateway.test/x", assign)).toBe(true);
    expect(assign).toHaveBeenCalledWith("https://accept.gateway.test/x");
    for (const bad of [null, "", "http://accept.gateway.test/x", "/relative", "javascript:alert(1)"]) {
      expect(goToGatewayPage(bad, assign)).toBe(false);
    }
    expect(assign).toHaveBeenCalledTimes(1);
  });

  it("the first payment goes to the gateway page only while it is unpaid there", () => {
    const view = { customerPaymentStep: "REDIRECT" as const, redirectUrl: "https://g.test/pay", paymentState: "NOT_STARTED" as const };
    expect(gatewayPaymentPage(view)).toBe("https://g.test/pay");
    expect(gatewayPaymentPage({ ...view, paymentState: "REQUIRES_CUSTOMER_ACTION" })).toBe("https://g.test/pay");
    for (const paymentState of ["SUCCESS", "PROCESSING", "FAILED", "RECONCILIATION_REQUIRED"] as const) {
      expect(gatewayPaymentPage({ ...view, paymentState })).toBeNull();
    }
    expect(gatewayPaymentPage({ ...view, customerPaymentStep: "CARD_FORM" })).toBeNull();
  });

  it("any gateway that takes payments on its own page is one this website can use", () => {
    expect(usesGatewayPage({ customerPaymentStep: "REDIRECT" })).toBe(true);
    expect(websiteCanCollectPayment({ providerCode: "paymob", customerPaymentStep: "REDIRECT" })).toBe(true);
    expect(websiteCanCollectPayment({ providerCode: "paymob", customerPaymentStep: "CARD_FORM" })).toBe(false);
  });
});

describe("renewal bank check on the gateway's own page (D170)", () => {
  it("sends the shopper to the gateway page; the page reads the result when they come back", async () => {
    const { authenticateRenewalPayment } = await import("./renewalAuthentication");
    const complete = vi.fn();
    const loadStripe = vi.fn();
    const goToGatewayPage = vi.fn(() => true);
    const result = await authenticateRenewalPayment({
      start: async () => ({
        cycleNumber: 3,
        providerCode: "paymob",
        customerPaymentStep: "REDIRECT",
        publishableKey: null,
        clientSecret: null,
        redirectUrl: "https://accept.gateway.test/3ds/abc",
      }),
      complete,
      loadStripe,
      goToGatewayPage,
    });
    expect(result).toEqual({ kind: "redirected" });
    expect(goToGatewayPage).toHaveBeenCalledWith("https://accept.gateway.test/3ds/abc");
    expect(loadStripe).not.toHaveBeenCalled();
    expect(complete).not.toHaveBeenCalled();
  });

  it("says the bank check is unavailable when the gateway gave no page", async () => {
    const { authenticateRenewalPayment } = await import("./renewalAuthentication");
    await expect(
      authenticateRenewalPayment({
        start: async () => ({
          cycleNumber: 3,
          providerCode: "paymob",
          customerPaymentStep: "REDIRECT",
          publishableKey: null,
          clientSecret: null,
          redirectUrl: null,
        }),
        complete: vi.fn(),
        loadStripe: vi.fn(),
        goToGatewayPage: () => false,
      }),
    ).rejects.toMatchObject({ messageKey: "subs.auth.unavailable" });
  });
});
