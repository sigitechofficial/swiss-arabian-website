import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { trackerMonth } from "../testing/trackerMonth";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api/apiError";
import { englishTranslator } from "@/lib/i18n/messages";
import { confirmTestMarket, noActions, resetTestMarket, testSubscriptionSettings } from "../testing/subscriptionMarket";
import { AccountSubscriptionDetailPageView } from "./AccountSubscriptionDetailPageView";
import { PAYMENT_RETRY_UNCONFIRMED } from "../utils/subscriptionManagement";
import { buildSubscriptionMonths } from "../utils/subscriptionMonthlyTracker";
import type { SubscriptionDetail, SubscriptionPaymentRecovery } from "../types/subscription.types";
import { aCycle, anAgreement, aPaymentMethod, aQueueItem, aRecovery } from "../testing/subscriptionAnswers";

const apiGet = vi.hoisted(() => vi.fn());
const apiPost = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args),
  apiPut: vi.fn(),
}));

const getStripe = vi.hoisted(() => vi.fn());

vi.mock("@/lib/stripe/getStripe", () => ({
  getStripe: (...args: unknown[]) => getStripe(...args),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/account/subscription/sub-1",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("@/components/motion", () => ({
  Reveal: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

function recovery(overrides: Partial<SubscriptionPaymentRecovery> = {}): SubscriptionPaymentRecovery {
  return aRecovery({ cycleNumber: 2, status: "FAILED", retryEligible: true, ...overrides });
}

function agreement(overrides: Partial<SubscriptionDetail> = {}): SubscriptionDetail {
  return anAgreement({
    id: "sub-1",
    planId: "plan",
    planCode: "MONTHLY_65",
    planName: "Scent Club Monthly",
    planVersionId: "ver",
    versionNumber: 1,
    amount: "60.00",
    currencyCode: "AED",
    shippingMode: "INCLUDED",
    shippingAmount: "0.00",
    monthlyTotal: "60.00",
    intervalUnit: "MONTH",
    intervalCount: 1,
    selectionMode: "QUEUE",
    audience: "MEN",
    status: "ACTIVE",
    billingEnabled: true,
    nextBillingAt: "2026-11-22T12:30:20.177Z",
    registeredAt: "2026-10-22T00:00:00.000Z",
    planStatus: "PUBLISHED",
    billable: true,
    queue: [
      aQueueItem({ variantId: "a", sku: "VPEA107501", position: 1 }),
      aQueueItem({ variantId: "b", sku: "VORA141201", position: 2 }),
    ],
    consent: null,
    billingCycles: [
      aCycle({ cycleNumber: 1, status: "PAID", sku: "VPEA107501", orderId: "order-1", orderNumber: "UAE-PAID" }),
      aCycle({ cycleNumber: 2, status: "FAILED", sku: "VORA141201" }),
      aCycle({ cycleNumber: 3, status: "SKIPPED", sku: "VORA141201" }),
    ],
    paymentRecovery: recovery(),
    ...overrides,
    // Retry is offered as the backend decides it (eligible failed or action-required cycle).
    actions: {
      ...noActions(),
      canPause: true,
      canSkip: true,
      canCancel: true,
      canRetryPayment: retryOffered(overrides.paymentRecovery === undefined ? recovery() : overrides.paymentRecovery),
      ...(overrides.actions ?? {}),
    },
  });
}

function retryOffered(value: SubscriptionPaymentRecovery | null | undefined): boolean {
  return Boolean(value?.retryEligible && (value.status === "FAILED" || value.status === "ACTION_REQUIRED"));
}

let current = agreement();

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AccountSubscriptionDetailPageView id="sub-1" />
    </QueryClientProvider>,
  );
}

async function confirmRetry() {
  fireEvent.click(await screen.findByRole("button", { name: "Retry Payment" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm retry" }));
}

describe("subscription payment recovery", () => {
  beforeEach(() => {
    current = agreement();
    apiGet.mockReset();
    apiPost.mockReset();
    apiGet.mockImplementation((path: string) => {
      if (String(path).includes("addresses")) return Promise.resolve([]);
      if (String(path).includes("consent")) return Promise.resolve({ available: false });
      if (String(path).includes("subscription-settings")) return Promise.resolve(testSubscriptionSettings());
      return Promise.resolve(current);
    });
    getStripe.mockReset();
    confirmTestMarket();
  });

  afterEach(() => {
    cleanup();
    resetTestMarket();
  });

  it("shows Retry Payment when the failed cycle is eligible", async () => {
    renderPage();
    expect(await screen.findByRole("heading", { name: "November payment" })).toBeInTheDocument();
    expect(screen.getByText("This month’s payment didn’t go through, so this month’s box is on hold.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry Payment" })).toBeEnabled();
    expect(trackerMonth(2)).toBeInTheDocument();
  });

  it("hides Retry Payment when the backend says it is not eligible", async () => {
    current = agreement({ paymentRecovery: recovery({ retryEligible: false }) });
    renderPage();
    expect(await screen.findByRole("heading", { name: "November payment" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry Payment" })).not.toBeInTheDocument();
    cleanup();
    current = agreement({ paymentRecovery: recovery({ status: "NONE", retryEligible: false, cycleNumber: null }) });
    renderPage();
    await screen.findByRole("heading", { name: "Scent Club Monthly" });
    expect(screen.queryByRole("heading", { name: "November payment" })).not.toBeInTheDocument();
  });

  it("words action-required and offers bank authentication only from canAuthenticatePayment", async () => {
    current = agreement({
      paymentRecovery: recovery({
        status: "ACTION_REQUIRED",
        customerActionRequired: true,
      }),
      billingCycles: [
        aCycle({ cycleNumber: 1, status: "PAID", sku: "VPEA107501", orderId: "order-1", orderNumber: "UAE-PAID" }),
        aCycle({ cycleNumber: 2, status: "ACTION_REQUIRED", sku: "VORA141201" }),
      ],
    });
    renderPage();
    expect(await screen.findByText("Your bank needs you to confirm this month’s payment.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry Payment" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Complete payment" })).not.toBeInTheDocument();
  });

  it("blocks retry while a payment is processing or still being verified", async () => {
    current = agreement({
      paymentRecovery: recovery({
        status: "PROCESSING",
        retryEligible: false,
      }),
      billingCycles: [
        aCycle({ cycleNumber: 1, status: "PAID", sku: "VPEA107501", orderId: "order-1", orderNumber: "UAE-PAID" }),
        aCycle({ cycleNumber: 2, status: "PROCESSING", sku: "VORA141201" }),
      ],
    });
    renderPage();
    expect(await screen.findByText("Payment processing.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry Payment" })).not.toBeInTheDocument();
    expect(trackerMonth(2)).toHaveTextContent("Processing");
    expect(trackerMonth(2)).not.toHaveTextContent("Paid");
    cleanup();

    current = agreement({
      paymentRecovery: recovery({
        status: "RECONCILIATION_REQUIRED",
        retryEligible: false,
      }),
      billingCycles: [
        aCycle({ cycleNumber: 1, status: "PAID", sku: "VPEA107501", orderId: "order-1", orderNumber: "UAE-PAID" }),
        aCycle({ cycleNumber: 2, status: "RECONCILIATION_REQUIRED", sku: "VORA141201" }),
      ],
    });
    renderPage();
    expect(await screen.findByText("Payment verification pending.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry Payment" })).not.toBeInTheDocument();
    expect(trackerMonth(2)).toHaveTextContent("Needs review");
    expect(trackerMonth(2)).not.toHaveTextContent("Payment failed");
  });

  it("does not offer a payment retry when the order is still being recovered", async () => {
    current = agreement({
      paymentRecovery: recovery({
        status: "ORDER_RECOVERY",
        retryEligible: false,
      }),
      billingCycles: [
        aCycle({ cycleNumber: 1, status: "PAID", sku: "VPEA107501", orderId: "order-1", orderNumber: "UAE-PAID" }),
        aCycle({ cycleNumber: 2, status: "PAID", sku: "VORA141201" }),
      ],
    });
    renderPage();
    expect(await screen.findByText("Payment received — Order confirmation in progress.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry Payment" })).not.toBeInTheDocument();
    // The paid month shows its order; the payment word is no longer glued to the fragrance name.
    expect(trackerMonth(2)).not.toHaveTextContent("Payment failed");
    expect(trackerMonth(2)).toHaveTextContent("Order pending");
    expect(trackerMonth(2).textContent).not.toMatch(/UAE-/);
  });

  it("sends one retry request when Confirm retry is clicked twice", async () => {
    let release: (value: SubscriptionDetail) => void = () => undefined;
    apiPost.mockImplementation(
      () =>
        new Promise<SubscriptionDetail>((resolve) => {
          release = resolve;
        }),
    );
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Retry Payment" }));
    const confirm = screen.getByRole("button", { name: "Confirm retry" });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(apiPost).toHaveBeenCalledTimes(1));
    expect(apiPost).toHaveBeenCalledWith("/storefront/subscriptions/sub-1/payment/retry", { zoneCode: "UAE" });
    const body = apiPost.mock.calls[0][1] as Record<string, unknown>;
    expect(body).not.toHaveProperty("amount");
    expect(body).not.toHaveProperty("instrumentId");
    expect(body).not.toHaveProperty("cycleNumber");
    release(current);
  });

  it("refreshes after an ambiguous network error and does not replay the retry", async () => {
    apiPost.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    renderPage();
    const getsBefore = apiGet.mock.calls.length;
    await confirmRetry();
    expect(await screen.findByRole("alert")).toHaveTextContent(englishTranslator(PAYMENT_RETRY_UNCONFIRMED));
    expect(screen.getByRole("alert")).not.toHaveTextContent(/charge failed/i);
    await waitFor(() => expect(apiGet.mock.calls.length).toBeGreaterThan(getsBefore));
    expect(apiPost).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Retry Payment" })).toBeInTheDocument();

    current = agreement({ paymentRecovery: recovery({ retryEligible: false }) });
    apiPost.mockRejectedValueOnce(new TypeError("timeout"));
    await confirmRetry();
    await waitFor(() => expect(screen.queryByRole("button", { name: "Retry Payment" })).not.toBeInTheDocument());
    expect(apiPost).toHaveBeenCalledTimes(2);

    for (const status of [401, 403, 404, 409, 422]) {
      cleanup();
      current = agreement();
      apiPost.mockReset();
      apiPost.mockRejectedValueOnce(new ApiClientError(status, { message: `backend ${status}`, code: `CODE_${status}` }));
      renderPage();
      await confirmRetry();
      expect(await screen.findByRole("alert")).toHaveTextContent(`backend ${status}`);
      expect(screen.getByRole("alert")).not.toHaveTextContent(/charge failed/i);
      expect(apiPost).toHaveBeenCalledTimes(1);
    }
  });

  it("updates the monthly tracker from the returned subscription detail", async () => {
    const updated = agreement({
      paymentRecovery: recovery({ status: "NONE", retryEligible: false, cycleNumber: null }),
      billingCycles: [
        aCycle({ cycleNumber: 1, status: "PAID", sku: "VPEA107501", orderId: "order-1", orderNumber: "UAE-PAID" }),
        aCycle({ cycleNumber: 2, status: "PAID", sku: "VORA141201", orderId: "order-2", orderNumber: "UAE-ORDER-2" }),
        aCycle({ cycleNumber: 3, status: "SKIPPED", sku: "VORA141201" }),
      ],
    });
    apiPost.mockImplementation(async () => {
      current = updated;
      return updated;
    });
    renderPage();
    expect(await screen.findByRole("heading", { name: "November payment" })).toBeInTheDocument();
    expect(trackerMonth(2)).toHaveTextContent("Payment failed");
    await confirmRetry();
    await waitFor(() => expect(trackerMonth(2)).toHaveTextContent("UAE-ORDER-2"));
    // Recovered: the order shows and the failure is gone (the payment word is no longer glued to the name).
    expect(trackerMonth(2)).not.toHaveTextContent("Payment failed");
    expect(trackerMonth(1)).toHaveTextContent("UAE-PAID");
    expect(trackerMonth(3)).toHaveTextContent("Skipped");
    expect(screen.queryByRole("heading", { name: "November payment" })).not.toBeInTheDocument();
    expect(buildSubscriptionMonths({
      mode: "QUEUE",
      status: "ACTIVE",
      billingEnabled: true,
      nextBillingAt: null,
      queue: [],
      cycles: [aCycle({ cycleNumber: 2, status: "PROCESSING" })],
    })[1]?.payment).toBe("PROCESSING");
  });

  it("follows the backend card-replacement permission", async () => {
    current = agreement({
      paymentMethod: aPaymentMethod({ brand: "visa", last4: "4242", expiryMonth: 12, expiryYear: 2030, status: "ACTIVE" }),
      actions: { ...noActions(), canPause: true, canCancel: true, canReplacePaymentMethod: true, canRetryPayment: true },
    });
    renderPage();
    expect(await screen.findByRole("button", { name: "Change Payment Method" })).toBeInTheDocument();
    expect(screen.getByText("To pay with another card, change it under Payment Method above first.")).toBeInTheDocument();
    expect(apiPost).not.toHaveBeenCalled();
    cleanup();

    current = agreement({
      paymentMethod: aPaymentMethod({ brand: "visa", last4: "4242", expiryMonth: 12, expiryYear: 2030, status: "ACTIVE" }),
      paymentRecovery: recovery({
        status: "PROCESSING",
        retryEligible: false,
      }),
      actions: { ...noActions(), canCancel: true },
    });
    renderPage();
    expect(await screen.findByText("Payment processing.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change Payment Method" })).not.toBeInTheDocument();
    expect(screen.queryByText("To pay with another card, change it under Payment Method above first.")).not.toBeInTheDocument();
    expect(apiPost).not.toHaveBeenCalled();
  });

  it("an expired card: shown as expired, the reason given, and changing the card offered instead of a retry", async () => {
    current = agreement({
      paymentMethod: aPaymentMethod({ brand: null, last4: "0000", expiryMonth: 12, expiryYear: 2026, status: "ACTIVE", expired: true }),
      paymentRecovery: recovery({ failureReason: "CARD_EXPIRED" }),
      actions: { ...noActions(), canCancel: true, canReplacePaymentMethod: true, canRetryPayment: false },
    });
    renderPage();
    expect(await screen.findByText("Your saved card has expired.")).toBeInTheDocument();
    expect(screen.getByText(/Expired 12\/2026/)).toBeInTheDocument();
    expect(screen.queryByText(/· Active/)).not.toBeInTheDocument();
    expect(
      screen.getByText("Change the card under Payment Method above; this month’s payment is then taken from the new card."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry Payment" })).not.toBeInTheDocument();
  });

  it("paused after every try failed: says to change the card then resume, and that this month is not charged", async () => {
    current = agreement({
      status: "PAUSED",
      paymentRecovery: recovery({ failureReason: "CARD_DECLINED" }),
      actions: { ...noActions(), canResume: true, canReplacePaymentMethod: true, canRetryPayment: false },
    });
    renderPage();
    expect(
      await screen.findByText(
        "Change the card under Payment Method above, then resume your subscription. This month is not charged; your next box is charged on your next billing day.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/this month’s payment is then taken from the new card/)).not.toBeInTheDocument();
    expect(
      screen.getByText(
        "This month’s payment didn’t go through on any try, so this month’s box will not be sent and nothing is charged for it.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/box is on hold/)).not.toBeInTheDocument();
  });

  it("cancelled with an unpaid month: says nothing is charged or sent, not that the box is on hold", async () => {
    current = agreement({
      status: "CANCELLED",
      paymentRecovery: recovery({ failureReason: "CARD_DECLINED" }),
      actions: noActions(),
    });
    renderPage();
    expect(
      await screen.findByText(
        "This month’s payment didn’t go through. The plan is cancelled, so nothing will be charged or sent.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Your bank declined the saved card.")).toBeInTheDocument();
    expect(screen.queryByText(/box is on hold/)).not.toBeInTheDocument();
  });

  it("says when the customer's retry did not go through (the page alone would not change)", async () => {
    current = agreement({
      paymentMethod: aPaymentMethod({ brand: "visa", last4: "4242", expiryMonth: 12, expiryYear: 2030, status: "ACTIVE" }),
      paymentRecovery: recovery({ failureReason: "CARD_DECLINED" }),
      actions: { ...noActions(), canCancel: true, canReplacePaymentMethod: true, canRetryPayment: true },
    });
    apiPost.mockResolvedValue(current);
    renderPage();
    expect(await screen.findByText("Your bank declined the saved card.")).toBeInTheDocument();
    expect(screen.queryByText("This retry didn’t go through.")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry Payment" }));
    fireEvent.click(await screen.findByRole("button", { name: "Confirm retry" }));
    expect(await screen.findByText("This retry didn’t go through.")).toBeInTheDocument();
  });

  it("words a scheduled automatic retry with its date and the retries left", async () => {
    current = agreement({
      paymentRecovery: recovery({
        status: "RETRY_SCHEDULED",
        retryEligible: false,
        retriesRemaining: 2,
        nextAutomaticRetryAt: "2026-12-03T08:00:00.000Z",
      }),
    });
    renderPage();
    expect(await screen.findByText(/We’ll try this payment again on/)).toBeInTheDocument();
    expect(screen.getByText("2 automatic retries left.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry Payment" })).not.toBeInTheDocument();
    expect(screen.queryByText(/RETRY_SCHEDULED/)).not.toBeInTheDocument();
  });

  it("authenticates a renewal with the bank using the returned key, then shows the backend's view", async () => {
    current = agreement({
      paymentRecovery: recovery({ status: "ACTION_REQUIRED", customerActionRequired: true }),
      actions: { ...noActions(), canAuthenticatePayment: true },
    });
    const settled = agreement({ paymentRecovery: recovery({ status: "NONE", retryEligible: false, cycleNumber: null }) });
    const handleNextAction = vi.fn().mockResolvedValue({ paymentIntent: { status: "succeeded" } });
    getStripe.mockResolvedValue({ handleNextAction });
    apiPost.mockImplementation(async (path: string) => {
      if (path.endsWith("/payment/authentication")) {
        return { cycleNumber: 2, providerCode: "stripe", publishableKey: "pk_live_market", clientSecret: "pi_2_secret_x" };
      }
      if (path.endsWith("/payment/authentication/complete")) {
        current = settled;
        return settled;
      }
      throw new Error(`unexpected ${path}`);
    });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Complete payment" }));
    await waitFor(() => expect(screen.queryByRole("heading", { name: "November payment" })).not.toBeInTheDocument());
    expect(apiPost).toHaveBeenNthCalledWith(1, "/storefront/subscriptions/sub-1/payment/authentication", {
      zoneCode: "UAE",
      // D170: only a gateway that runs the bank check on its own page uses it; this page, marked.
      returnUrl: expect.stringContaining("gatewayReturn=authentication") as unknown,
    });
    // The live key is used as given: no test-key filter.
    expect(getStripe).toHaveBeenCalledWith("pk_live_market");
    expect(handleNextAction).toHaveBeenCalledWith({ clientSecret: "pi_2_secret_x" });
    expect(apiPost).toHaveBeenNthCalledWith(2, "/storefront/subscriptions/sub-1/payment/authentication/complete", { zoneCode: "UAE" });
  });

  it("still asks the backend when the shopper closes the bank window, and says the bank did not confirm", async () => {
    current = agreement({
      paymentRecovery: recovery({ status: "ACTION_REQUIRED", customerActionRequired: true }),
      actions: { ...noActions(), canAuthenticatePayment: true },
    });
    getStripe.mockResolvedValue({
      handleNextAction: vi.fn().mockResolvedValue({ error: { message: "Authentication was cancelled." } }),
    });
    apiPost.mockImplementation(async (path: string) =>
      path.endsWith("/complete")
        ? current
        : { cycleNumber: 2, providerCode: "stripe", publishableKey: "pk_test_market", clientSecret: "pi_2_secret_x" },
    );
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Complete payment" }));
    expect(await screen.findByText("The bank didn’t confirm the payment. The status above is up to date.")).toBeInTheDocument();
    expect(screen.getByText("Authentication was cancelled.")).toBeInTheDocument();
    expect(apiPost).toHaveBeenCalledTimes(2);
  });

  it("shows payment-method-not-available for a provider without a card form here", async () => {
    current = agreement({
      paymentRecovery: recovery({ status: "ACTION_REQUIRED", customerActionRequired: true }),
      actions: { ...noActions(), canAuthenticatePayment: true },
    });
    apiPost.mockResolvedValue({ cycleNumber: 2, providerCode: "paymob", publishableKey: "pk", clientSecret: "secret" });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Complete payment" }));
    expect(
      await screen.findByText("This payment method isn’t available on this site yet. Nothing was charged. Please contact us to continue."),
    ).toBeInTheDocument();
    expect(getStripe).not.toHaveBeenCalled();
    expect(apiPost).toHaveBeenCalledTimes(1);
  });

  it("shows the server's sentence when authentication is refused", async () => {
    current = agreement({
      paymentRecovery: recovery({ status: "ACTION_REQUIRED", customerActionRequired: true }),
      actions: { ...noActions(), canAuthenticatePayment: true },
    });
    apiPost.mockRejectedValue(
      new ApiClientError(422, { code: "SUB_SUBSCRIPTION_NOT_RECOVERABLE", message: "لا يمكن إكمال هذه الدفعة الآن." }),
    );
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Complete payment" }));
    expect(await screen.findByText("لا يمكن إكمال هذه الدفعة الآن.")).toBeInTheDocument();
    expect(getStripe).not.toHaveBeenCalled();
  });

  it("a payment settled meanwhile refreshes the page and says so (no 'please refresh')", async () => {
    current = agreement({
      paymentRecovery: recovery({ status: "ACTION_REQUIRED", customerActionRequired: true }),
      actions: { ...noActions(), canAuthenticatePayment: true },
    });
    apiPost.mockRejectedValue(
      new ApiClientError(422, { code: "SUB_PAYMENT_AUTHENTICATION_NOT_NEEDED", message: "This payment doesn't need to be confirmed." }),
    );
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Complete payment" }));
    expect(await screen.findByText(/no longer needs your bank/)).toBeInTheDocument();
    expect(screen.queryByText("This payment doesn't need to be confirmed.")).not.toBeInTheDocument();
  });

  it("a bank approval this site cannot run is said plainly, never 'no longer needs your bank'", async () => {
    current = agreement({
      paymentRecovery: recovery({ status: "ACTION_REQUIRED", customerActionRequired: true }),
      actions: { ...noActions(), canAuthenticatePayment: true },
    });
    apiPost.mockRejectedValue(
      new ApiClientError(422, { code: "SUB_PAYMENT_AUTHENTICATION_UNAVAILABLE", message: "unavailable" }),
    );
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Complete payment" }));
    expect(await screen.findByText(/can’t be completed on this site/)).toBeInTheDocument();
    expect(screen.queryByText(/no longer needs your bank/)).not.toBeInTheDocument();
  });
});
