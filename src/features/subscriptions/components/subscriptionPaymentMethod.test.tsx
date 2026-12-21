import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api/apiError";
import { SubscriptionPaymentMethodSection } from "./SubscriptionPaymentMethodSection";
import {
  confirmSubscriptionPaymentMethod,
  startSubscriptionPaymentMethod,
} from "../api/subscription.api";
import { aPaymentMethod } from "../testing/subscriptionAnswers";

const apiPost = vi.hoisted(() => vi.fn());
const confirmSetup = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api/apiClient", () => ({
  apiGet: vi.fn(),
  apiPost: (...args: unknown[]) => apiPost(...args),
  apiPut: vi.fn(),
}));

vi.mock("@stripe/stripe-js", () => ({
  loadStripe: (key: string) => Promise.resolve({ publishableKey: key }),
}));

vi.mock("@stripe/react-stripe-js", () => ({
  Elements: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PaymentElement: () => <div>Card element</div>,
  useStripe: () => ({ confirmSetup }),
  useElements: () => ({}),
}));

const current = aPaymentMethod();

const agreement = {
  source: "ACCEPTED" as const,
  version: "s6b4-e765649c",
  text: "Subscription agreement. 3. Card authorisation. If you replace your card, this applies to the new card.",
  textLanguage: "en",
  textHash: "h".repeat(64),
  acceptedAt: "2026-11-01T00:00:00.000Z",
};

function renderCard(overrides: Partial<ComponentProps<typeof SubscriptionPaymentMethodSection>> = {}) {
  const onSaved = vi.fn(async () => undefined);
  render(
    <SubscriptionPaymentMethodSection
      subscriptionId="sub-a"
      zoneCode="UAE"
      paymentMethod={current}
      canReplace
      agreement={agreement}
      returnPath="/account/subscription/sub-a"
      onSaved={onSaved}
      {...overrides}
    />,
  );
  return { onSaved };
}

async function openReplacement() {
  fireEvent.click(screen.getByRole("button", { name: "Change Payment Method" }));
  // One line: charge the new card under the customer's own agreement.
  fireEvent.click(screen.getByRole("checkbox", { name: /^Charge this subscription to the new card, as set out in my subscription agreement/ }));
  fireEvent.click(screen.getByRole("button", { name: "Continue to card" }));
  expect(await screen.findByText("Card element")).toBeInTheDocument();
}

describe("subscription payment method replacement", () => {
  beforeEach(() => {
    apiPost.mockReset();
    confirmSetup.mockReset();
    apiPost.mockResolvedValue({ instrumentId: "inst-new", clientSecret: "seti_new_secret_abc", publishableKey: "pk_test_uae", providerCode: "stripe" });
    confirmSetup.mockResolvedValue({ setupIntent: { status: "succeeded" } });
  });

  it("opens the card change from the email's #payment-method link (F66)", () => {
    Element.prototype.scrollIntoView = () => undefined;
    window.history.replaceState(null, "", "/account/subscription/sub-a#payment-method");
    try {
      renderCard();
      expect(screen.getByRole("checkbox", { name: /^Charge this subscription to the new card/ })).toBeInTheDocument();
    } finally {
      window.history.replaceState(null, "", "/");
    }
  });

  it("shows the masked card and hides replacement when the backend does not allow it", () => {
    renderCard({ canReplace: false });
    // The scheme by its own name and the masked number, then expiry and state (one line, the name isolated for RTL).
    // UAE-G1303: the name and the number are isolated parts (FSI / LRI … PDI).
    const label = "\u2068Visa\u2069 · \u2066•••• 4242\u2069";
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByText(label).closest("p")).toHaveTextContent(`${label} · Expires 12/2030 · Active`);
    expect(screen.queryByRole("button", { name: "Change Payment Method" })).not.toBeInTheDocument();
    expect(screen.queryByText("4242424242424242")).not.toBeInTheDocument();
    expect(screen.queryByText(/pm_|inst-/)).not.toBeInTheDocument();
  });

  it("confirms the SetupIntent and sends only the backend instrument id", async () => {
    const { onSaved } = renderCard();
    await openReplacement();
    expect(apiPost).toHaveBeenCalledWith("/storefront/subscriptions/sub-a/payment-method/setup", {
      zoneCode: "UAE",
      recurringUseAccepted: true,
      consentTextVersion: "s6b4-e765649c",
      consentTextHash: "h".repeat(64),
      // D170: only a gateway that saves cards on its own page uses it; this page, with the marker.
      returnUrl: expect.stringContaining("gatewayReturn=card") as unknown,
    });
    fireEvent.click(screen.getByRole("button", { name: "Save replacement card" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(confirmSetup).toHaveBeenCalledWith(expect.objectContaining({ redirect: "if_required" }));
    // Elements already holds the setup's client secret: Stripe refuses it passed again.
    expect(confirmSetup.mock.calls[0][0]).not.toHaveProperty("clientSecret");
    expect(apiPost).toHaveBeenLastCalledWith("/storefront/subscriptions/sub-a/payment-method/confirm", {
      zoneCode: "UAE",
      instrumentId: "inst-new",
    });
    expect(JSON.stringify(apiPost.mock.calls)).not.toMatch(/payment-intents|payment_intents|\/checkout|charge|set-default/);
    expect(screen.getByText(/•••• 4242/)).toBeInTheDocument();
  });

  it("D170: a gateway that saves cards on its own page: the shopper goes there, no card form", async () => {
    const assign = vi.fn();
    const original = window.location;
    Object.defineProperty(window, "location", { configurable: true, value: { ...original, href: original.href, search: "", assign } });
    try {
      apiPost.mockResolvedValueOnce({
        instrumentId: "inst-gw",
        clientSecret: null,
        publishableKey: null,
        providerCode: "paymob",
        customerPaymentStep: "REDIRECT",
        redirectUrl: "https://accept.gateway.test/save/abc",
      });
      renderCard();
      fireEvent.click(screen.getByRole("button", { name: "Change Payment Method" }));
      fireEvent.click(screen.getByRole("checkbox", { name: /^Charge this subscription to the new card, as set out in my subscription agreement/ }));
      fireEvent.click(screen.getByRole("button", { name: "Continue to card" }));
      await waitFor(() => expect(assign).toHaveBeenCalledWith("https://accept.gateway.test/save/abc"));
      expect(window.sessionStorage.getItem("sa-sub-gateway-card:sub-a")).toBe("inst-gw");
      expect(screen.queryByText("Card element")).not.toBeInTheDocument();
      expect(apiPost).not.toHaveBeenCalledWith(expect.stringContaining("/confirm"), expect.anything());
    } finally {
      Object.defineProperty(window, "location", { configurable: true, value: original });
      window.sessionStorage.clear();
    }
  });

  it("D170: back from the gateway's page, the server confirms the card it saved (read from the gateway)", async () => {
    window.sessionStorage.setItem("sa-sub-gateway-card:sub-a", "inst-gw");
    window.history.replaceState(null, "", "/account/subscription/sub-a?gatewayReturn=card");
    apiPost.mockResolvedValueOnce({});
    try {
      const { onSaved } = renderCard();
      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
      expect(apiPost).toHaveBeenCalledWith("/storefront/subscriptions/sub-a/payment-method/confirm", {
        zoneCode: "UAE",
        instrumentId: "inst-gw",
      });
      // The marker is dropped (a reload does not confirm twice) and the kept card id is used once.
      expect(window.location.search).toBe("");
      expect(window.sessionStorage.getItem("sa-sub-gateway-card:sub-a")).toBeNull();
    } finally {
      window.history.replaceState(null, "", "/");
      window.sessionStorage.clear();
    }
  });

  it("saves a card the provider verified on the server (test payment) without a card form", async () => {
    apiPost.mockResolvedValueOnce({
      instrumentId: "inst-test",
      clientSecret: null,
      publishableKey: null,
      providerCode: "smoke_payment",
      customerPaymentStep: "NONE",
    });
    const { onSaved } = renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Change Payment Method" }));
    fireEvent.click(screen.getByRole("checkbox", { name: /^Charge this subscription to the new card, as set out in my subscription agreement/ }));
    fireEvent.click(screen.getByRole("button", { name: "Continue to card" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(apiPost).toHaveBeenLastCalledWith("/storefront/subscriptions/sub-a/payment-method/confirm", {
      zoneCode: "UAE",
      instrumentId: "inst-test",
    });
    expect(screen.queryByText("Card element")).not.toBeInTheDocument();
    expect(confirmSetup).not.toHaveBeenCalled();
    expect(screen.queryByText(/isn’t available on this site/)).not.toBeInTheDocument();
  });

  it("keeps the previous card when verification or a renewal charge blocks replacement", async () => {
    apiPost.mockImplementation(async (path: string) => {
      if (String(path).endsWith("/confirm")) {
        throw new ApiClientError(422, { code: "SUB_PAYMENT_METHOD_UNVERIFIED", message: "The card setup was not verified." });
      }
      return { instrumentId: "inst-new", clientSecret: "seti_new_secret_abc", publishableKey: "pk_test_uae", providerCode: "stripe" };
    });
    const { onSaved } = renderCard();
    await openReplacement();
    fireEvent.click(screen.getByRole("button", { name: "Save replacement card" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The card setup was not verified.");
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getByText(/•••• 4242/)).toBeInTheDocument();

    apiPost.mockImplementation(async (path: string) => {
      if (String(path).endsWith("/confirm")) {
        throw new ApiClientError(409, {
          code: "SUB_PAYMENT_METHOD_RENEWAL_PENDING",
          message: "A renewal charge is already in progress for this subscription.",
        });
      }
      return { instrumentId: "inst-new", clientSecret: "seti_new_secret_abc", publishableKey: "pk_test_uae", providerCode: "stripe" };
    });
    fireEvent.click(screen.getByRole("button", { name: "Save replacement card" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("A renewal charge is already in progress");
    expect(screen.getByText(/•••• 4242/)).toBeInTheDocument();
  });

  it("does not confirm a card when Stripe authentication is cancelled", async () => {
    confirmSetup.mockResolvedValue({ error: { code: "setup_intent_authentication_failure", type: "invalid_request_error" } });
    const { onSaved } = renderCard();
    await openReplacement();
    fireEvent.click(screen.getByRole("button", { name: "Save replacement card" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/bank couldn't confirm this card, so it wasn't saved/i);
    expect(apiPost).toHaveBeenCalledTimes(1);
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getByText(/•••• 4242/)).toBeInTheDocument();
  });

  it("a declined card adds no second line under Stripe's own field message (U95/U110)", async () => {
    confirmSetup.mockResolvedValue({ error: { type: "card_error", code: "card_declined", decline_code: "generic_decline", message: "Your card was declined." } });
    const { onSaved } = renderCard();
    await openReplacement();
    fireEvent.click(screen.getByRole("button", { name: "Save replacement card" }));
    await waitFor(() => expect(confirmSetup).toHaveBeenCalled());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("updates only the subscription whose card form was submitted", async () => {
    const savedA = vi.fn(async () => undefined);
    const savedB = vi.fn(async () => undefined);
    render(
      <>
        <SubscriptionPaymentMethodSection
          subscriptionId="sub-a"
          zoneCode="UAE"
          paymentMethod={current}
          canReplace
          agreement={agreement}
          returnPath="/account/subscription/sub-a"
          onSaved={savedA}
        />
        <SubscriptionPaymentMethodSection
          subscriptionId="sub-b"
          zoneCode="UAE"
          paymentMethod={{ ...current, last4: "1111" }}
          canReplace
          agreement={agreement}
          returnPath="/account/subscription/sub-b"
          onSaved={savedB}
        />
      </>,
    );
    const changeButtons = screen.getAllByRole("button", { name: "Change Payment Method" });
    fireEvent.click(changeButtons[0]!);
    fireEvent.click(screen.getAllByRole("checkbox")[0]!);
    fireEvent.click(screen.getAllByRole("button", { name: "Continue to card" })[0]!);
    expect(await screen.findByText("Card element")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save replacement card" }));
    await waitFor(() => expect(savedA).toHaveBeenCalledTimes(1));
    expect(savedB).not.toHaveBeenCalled();
    expect(apiPost.mock.calls.every((call) => String(call[0]).includes("sub-a"))).toBe(true);
    expect(JSON.stringify(apiPost.mock.calls)).not.toContain("sub-b");
    expect(screen.getByText(/•••• 1111/)).toBeInTheDocument();
  });

  it("posts setup and confirm for the subscription id it is given", async () => {
    await startSubscriptionPaymentMethod("sub-b", {
      zoneCode: "UAE",
      recurringUseAccepted: true,
      consentTextVersion: "s6b4-e765649c",
      consentTextHash: "h".repeat(64),
    });
    await confirmSubscriptionPaymentMethod("sub-b", { zoneCode: "UAE", instrumentId: "inst-b" });
    expect(apiPost).toHaveBeenNthCalledWith(1, "/storefront/subscriptions/sub-b/payment-method/setup", {
      zoneCode: "UAE",
      recurringUseAccepted: true,
      consentTextVersion: "s6b4-e765649c",
      consentTextHash: "h".repeat(64),
    });
    expect(apiPost).toHaveBeenNthCalledWith(2, "/storefront/subscriptions/sub-b/payment-method/confirm", {
      zoneCode: "UAE",
      instrumentId: "inst-b",
    });
  });
});
