import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { trackerMonth } from "../testing/trackerMonth";
import type { ComponentProps, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api/apiError";
import { englishTranslator } from "@/lib/i18n/messages";
import { formatMoney } from "@/lib/format/money";
import { customerOrderStatusDisplay } from "@/features/orders/utils/orderStatus";
import { confirmTestMarket, resetTestMarket, testSubscriptionSettings } from "../testing/subscriptionMarket";
import { AccountSubscriptionDetailPageView } from "./AccountSubscriptionDetailPageView";
import { RENEWAL_CHARGE_PENDING_WARNING, SubscriptionManageSection } from "./SubscriptionManageSection";
import { SubscriptionMonthlyTracker } from "./SubscriptionMonthlyTracker";
import type { SubscriptionDetail, SubscriptionManagementActions } from "../types/subscription.types";
import { buildSubscriptionMonths } from "../utils/subscriptionMonthlyTracker";
import { aCycle, anAgreement, aQueueItem, someActions } from "../testing/subscriptionAnswers";

const apiGet = vi.hoisted(() => vi.fn());
const apiPost = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args),
  apiPut: vi.fn(),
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

const none: SubscriptionManagementActions = someActions();

function agreement(overrides: Partial<SubscriptionDetail> = {}): SubscriptionDetail {
  return anAgreement({
    id: "sub-1",
    planId: "plan",
    planCode: "MONTHLY_65",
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
    ],
    actions: { ...none, canPause: true, canSkip: true, canCancel: true },
    renewalChargePending: false,
    ...overrides,
  });
}

let current = agreement();

function billingLabel(iso: string): string {
  return new Date(iso).toLocaleDateString("en-AE", { year: "numeric", month: "long", day: "numeric" });
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AccountSubscriptionDetailPageView id="sub-1" />
    </QueryClientProvider>,
  );
}

function renderSection(
  props: Partial<ComponentProps<typeof SubscriptionManageSection>> = {},
) {
  return render(
    <SubscriptionManageSection
      actions={none}
      status="ACTIVE"
      busy={false}
      onPause={async () => undefined}
      onResume={async () => undefined}
      onSkip={async () => undefined}
      onCancel={async () => undefined}
      {...props}
    />,
  );
}

describe("subscription management controls", () => {
  beforeEach(() => {
    current = agreement();
    apiGet.mockReset();
    apiPost.mockReset();
    apiGet.mockImplementation((path: string) => {
      if (path.includes("addresses")) return Promise.resolve([]);
      if (path.includes("subscription-settings")) return Promise.resolve(testSubscriptionSettings());
      return Promise.resolve(current);
    });
    confirmTestMarket();
  });

  afterEach(() => {
    cleanup();
    resetTestMarket();
  });

  it("shows only the actions the backend permits", () => {
    renderSection({ actions: { ...none, canPause: true }, status: "PAUSED" });
    expect(screen.getByRole("button", { name: "Pause Subscription" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Resume Subscription" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Skip Next Month" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel Subscription" })).not.toBeInTheDocument();
  });

  it("pauses only after confirmation and then shows the paused date", async () => {
    let release: (value: SubscriptionDetail) => void = () => undefined;
    apiPost.mockImplementation(
      () =>
        new Promise<SubscriptionDetail>((resolve) => {
          release = resolve;
        }),
    );
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Pause Subscription" }));
    expect(screen.getByText(/Future renewals will pause/)).toBeInTheDocument();
    expect(screen.getByText(/already paid stay as they are/)).toBeInTheDocument();
    // The market lets customers pause up to 3 months: nothing is sent until a length is chosen.
    expect(screen.getByRole("button", { name: "Confirm pause" })).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: "1 month" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm pause" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Confirm pause" })).toBeDisabled());
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.queryByText(new RegExp(`Paused ${billingLabel("2026-10-23T10:00:00.000Z")}`))).not.toBeInTheDocument();
    expect(apiPost).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Confirm pause" }));
    expect(apiPost).toHaveBeenCalledTimes(1);
    expect(apiPost).toHaveBeenCalledWith("/storefront/subscriptions/sub-1/pause", {
      zoneCode: "UAE",
      months: 1,
    });
    current = agreement({
      status: "PAUSED",
      billingEnabled: false,
      pausedAt: "2026-10-23T10:00:00.000Z",
      actions: { ...none, canResume: true, canCancel: true },
    });
    release(current);
    expect(await screen.findByText(`Paused ${billingLabel("2026-10-23T10:00:00.000Z")}.`)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resume Subscription" })).toBeInTheDocument();
    expect(trackerMonth(1)).toHaveTextContent("UAE-PAID");
  });

  it("shows the next billing date returned after resume", async () => {
    current = agreement({
      status: "PAUSED",
      pausedAt: "2026-10-23T10:00:00.000Z",
      actions: { ...none, canResume: true },
    });
    apiPost.mockImplementation(async () => {
      current = agreement({
        status: "ACTIVE",
        nextBillingAt: "2027-02-22T12:30:20.177Z",
        resumedAt: "2026-10-23T11:00:00.000Z",
        actions: { ...none, canPause: true },
      });
      return current;
    });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Resume Subscription" }));
    expect(screen.getByText(/Nothing is charged now/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm resume" }));
    const resumed = billingLabel("2027-02-22T12:30:20.177Z");
    const oneMonthLater = billingLabel("2026-12-22T12:30:20.177Z");
    // The next-billing tile shows the date the backend returned (short form), not a computed one.
    expect((await screen.findAllByText("22 Feb 2027")).length).toBeGreaterThan(0);
    expect(screen.queryByText("22 Dec 2026")).not.toBeInTheDocument();
    void resumed;
    void oneMonthLater;
    expect(apiPost).toHaveBeenCalledWith("/storefront/subscriptions/sub-1/resume", { zoneCode: "UAE" });
  });

  it("reuses one Idempotency-Key for a failed skip and creates a new key for the next skip", async () => {
    let attempts = 0;
    apiPost.mockImplementation(async (path: string) => {
      if (!String(path).endsWith("/skip")) throw new Error(String(path));
      attempts += 1;
      if (attempts === 1) throw new TypeError("Failed to fetch");
      current = agreement({
        billingCycles: [
          aCycle({ cycleNumber: 1, status: "PAID", sku: "VPEA107501", orderId: "order-1", orderNumber: "UAE-PAID" }),
          aCycle({ cycleNumber: 2, status: "SKIPPED", sku: "VORA141201", orderId: "should-not-link", orderNumber: "SHOULD-NOT-SHOW" }),
        ],
      });
      return current;
    });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Skip Next Month" }));
    expect(screen.getByText(/Its fragrance is not lost/)).toBeInTheDocument();
    expect(screen.getByText(/Nothing is charged or sent for the month you skip/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm skip" }));
    expect(await screen.findByText(/Check your connection/)).toBeInTheDocument();
    const firstKey = (apiPost.mock.calls[0]?.[2] as { headers: { "Idempotency-Key": string } }).headers["Idempotency-Key"];
    fireEvent.click(screen.getByRole("button", { name: "Confirm skip" }));
    await waitFor(() => expect(apiPost).toHaveBeenCalledTimes(2));
    const secondKey = (apiPost.mock.calls[1]?.[2] as { headers: { "Idempotency-Key": string } }).headers["Idempotency-Key"];
    expect(secondKey).toBe(firstKey);
    await waitFor(() => expect(trackerMonth(2)).toHaveTextContent("Skipped"));
    expect(trackerMonth(2)).not.toHaveTextContent("SHOULD-NOT-SHOW");
    expect(trackerMonth(1)).toHaveTextContent("UAE-PAID");
    // The paid month links to tracking (its card and the latest-shipment card); a skipped month never does.
    expect(within(trackerMonth(2)).queryByRole("link", { name: "Track order" })).toBeNull();
    expect(new Set(screen.getAllByRole("link", { name: "Track order" }).map((link) => link.getAttribute("href"))).size).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "Skip Next Month" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm skip" }));
    await waitFor(() => expect(apiPost).toHaveBeenCalledTimes(3));
    const thirdKey = (apiPost.mock.calls[2]?.[2] as { headers: { "Idempotency-Key": string } }).headers["Idempotency-Key"];
    expect(thirdKey).not.toBe(firstKey);
    expect(apiPost.mock.calls[0]?.[0]).toBe("/storefront/subscriptions/sub-1/skip");
  });

  it("says the same thing about a box in its month, the top card, the year's counts and its order page (J-UX3, S1)", async () => {
    const preparing = { progressStep: 2 as const, stopped: null, active: true, payable: false, primaryAction: "TRACK" as const, note: null };
    const shipped = { progressStep: 3 as const, stopped: null, active: true, payable: false, primaryAction: "TRACK" as const, note: null };
    const refundPending = { progressStep: null, stopped: "REFUND_PENDING" as const, active: false, payable: false, primaryAction: "VIEW" as const, note: null };
    current = agreement({
      billingCycles: [
        aCycle({ cycleNumber: 1, status: "PAID", sku: "VPEA107501", orderId: "order-0", orderNumber: "UAE-REFUND", customerState: refundPending }),
        aCycle({ cycleNumber: 2, status: "PAID", sku: "VPEA107502", orderId: "order-1", orderNumber: "UAE-SHIPPED", customerState: shipped }),
        aCycle({ cycleNumber: 3, status: "PAID", sku: "VORA141201", orderId: "order-2", orderNumber: "UAE-PREPARING", customerState: preparing }),
      ],
    });
    renderPage();
    // Each box in its order page's own words (the orders list and order page read the same rule).
    const orderWord = (state: Parameters<typeof customerOrderStatusDisplay>[0]) => customerOrderStatusDisplay(state).label;
    // The newest box still coming is being prepared: the top card says so, never "on its way".
    const hero = (await screen.findByRole("heading", { name: "VORA141201" })).closest("section") as HTMLElement;
    expect(hero).toHaveTextContent(orderWord(preparing));
    expect(hero).not.toHaveTextContent(/on its way/i);
    // Its steps: paid and preparing done, preparing current, in the order tracker's words.
    expect(within(hero).getByRole("listitem", { current: "step" })).toHaveTextContent("Preparing");
    expect(trackerMonth(3)).toHaveTextContent(orderWord(preparing));
    // Only the box the courier has is "on its way"; the other is counted as being prepared.
    expect(screen.getByText(/1 being prepared · 1 on its way/)).toBeInTheDocument();
    expect(trackerMonth(2)).toHaveTextContent(orderWord(shipped));
    // A refund still to come says so, as on the order page (it read "Cancelled" before).
    expect(trackerMonth(1)).toHaveTextContent(orderWord(refundPending));
    expect(trackerMonth(1)).not.toHaveTextContent("Cancelled");
    // Not framed as a box still coming (amber): it left the delivery path.
    expect(trackerMonth(1).closest("li")).not.toHaveClass("border-[#C9842A]");
    expect(trackerMonth(2).closest("li")).toHaveClass("border-[#C9842A]");
  });

  it("names a box under review once, in its status, and keeps it as the box still coming (S4)", async () => {
    const review = { progressStep: null, stopped: "REVIEW" as const, active: true, payable: false, primaryAction: "VIEW" as const, note: null };
    current = agreement({
      billingCycles: [aCycle({ cycleNumber: 1, status: "PAID", sku: "VPEA107501", orderId: "order-1", orderNumber: "UAE-REVIEW", customerState: review })],
    });
    renderPage();
    const hero = (await screen.findByRole("heading", { name: "VPEA107501" })).closest("section") as HTMLElement;
    expect(within(hero).getAllByText(customerOrderStatusDisplay(review).label, { exact: false })).toHaveLength(1);
    expect(trackerMonth(1)).toHaveTextContent(customerOrderStatusDisplay(review).label);
    // Neither being prepared nor on its way: the year line counts neither.
    expect(screen.queryByText(/being prepared|on its way/)).not.toBeInTheDocument();
  });

  describe("a box returned and fully refunded", () => {
    /** The server's customer view of a box's order: delivered (step 4), or why it left the path. */
    const boxState = (progressStep: 4 | null, stopped: "CANCELLED" | "REFUND_PENDING" | "REFUNDED" | null = null) => ({
      progressStep,
      stopped,
      active: false,
      note: null,
      payable: false,
      primaryAction: "VIEW" as const,
    });
    /** Four paid months; the test says where each box's order stands. The other eight are still to come. */
    const fourPaid = (states: Array<ReturnType<typeof boxState>>, overrides: Partial<SubscriptionDetail> = {}) =>
      agreement({
        billingCycles: states.map((customerState, index) =>
          aCycle({ cycleNumber: index + 1, status: "PAID", sku: `SKU-${index + 1}`, orderId: `order-${index + 1}`, orderNumber: `UAE-${index + 1}`, customerState }),
        ),
        upcomingMonths: Array.from({ length: 8 }, (_, index) => ({
          status: "UPCOMING" as const,
          cycleNumber: index + 5,
          date: new Date(Date.UTC(2027, 1 + index, 22)).toISOString(),
          fragrance: null,
        })),
        ...overrides,
      });
    const yearCounts = () => screen.getByRole("heading", { name: "Your 12-month plan" }).nextElementSibling;

    it("is not counted as a paid month, and the year's counts say it was refunded", async () => {
      const states = [boxState(4), boxState(null, "REFUNDED"), boxState(4), boxState(4)];
      current = fourPaid(states);
      renderPage();
      // The cycle is still paid on the backend; the box's money is back, so three months are paid.
      expect(await screen.findByText("3 of 12 months")).toBeInTheDocument();
      expect(screen.queryByText("4 of 12 months")).not.toBeInTheDocument();
      expect(trackerMonth(2)).toHaveTextContent("Refunded");
      expect(yearCounts()).toHaveTextContent("3 delivered · 1 refunded · 8 to come");
      cleanup();
      // A cancelled plan counts the same months.
      current = fourPaid(states, { status: "CANCELLED", billingEnabled: false, cancelledAt: "2027-02-01T08:00:00.000Z", actions: none, upcomingMonths: [] });
      renderPage();
      expect(await screen.findByText("3 months paid")).toBeInTheDocument();
      expect(yearCounts()).toHaveTextContent("3 delivered · 1 refunded");
    });

    it("still counts a paid month whose box is delivered, cancelled or waiting for its refund, and names no refund", async () => {
      // Delivered with a return in progress reads as delivered; a refund still to come is not a refund yet.
      current = fourPaid([boxState(4), boxState(null, "REFUND_PENDING"), boxState(null, "CANCELLED"), boxState(4)]);
      renderPage();
      expect(await screen.findByText("4 of 12 months")).toBeInTheDocument();
      expect(yearCounts()).toHaveTextContent("2 delivered · 8 to come");
      expect(yearCounts()).not.toHaveTextContent(/refunded/i);
      cleanup();
      current = fourPaid([boxState(4), boxState(4), boxState(4), boxState(4)], { status: "CANCELLED", billingEnabled: false, cancelledAt: "2027-02-01T08:00:00.000Z", actions: none, upcomingMonths: [] });
      renderPage();
      expect(await screen.findByText("4 months paid")).toBeInTheDocument();
      expect(yearCounts()).toHaveTextContent("4 delivered");
      expect(yearCounts()).not.toHaveTextContent(/refunded/i);
    });
  });

  it("writes the billing card's prices with the dirham sign, never AED beside an amount (J-UX4)", async () => {
    renderPage();
    const billing = (await screen.findByRole("heading", { name: "Billing" })).closest("section") as HTMLElement;
    expect(within(billing).getByText("Monthly price").nextElementSibling).toHaveTextContent(formatMoney("60.00", "AED"));
    expect(billing).not.toHaveTextContent("AED");
  });

  it("tells the customer about a new price scheduled with notice, and says nothing without one (N6)", async () => {
    current = agreement({ upcomingPrice: { monthlyTotal: "65.00", effectiveAt: "2027-02-20T11:49:21.827Z" } });
    renderPage();
    const billing = (await screen.findByRole("heading", { name: "Billing" })).closest("section") as HTMLElement;
    const note = billing.querySelector("[data-subscription-upcoming-price]");
    expect(note).toHaveTextContent("20 Feb 2027");
    expect(note).toHaveTextContent(formatMoney("65.00", "AED"));
    cleanup();
    current = agreement();
    renderPage();
    const plain = (await screen.findByRole("heading", { name: "Billing" })).closest("section") as HTMLElement;
    expect(plain.querySelector("[data-subscription-upcoming-price]")).toBeNull();
  });

  it("lists the box's steps down the card when the card is narrow, as columns when it has room (J-UX5)", async () => {
    current = agreement({
      billingCycles: [aCycle({ cycleNumber: 1, status: "PAID", sku: "VPEA107501", orderId: "order-1", orderNumber: "UAE-PAID" })],
    });
    renderPage();
    const steps = await screen.findByTestId("box-steps");
    // The card's own width decides (a container query on the card's text column), not the screen's.
    expect(steps.parentElement).toHaveClass("@container");
    expect(steps).toHaveClass("grid-cols-1", "@min-[24rem]:grid-cols-4");
    expect(within(steps).getAllByRole("listitem")).toHaveLength(4);
  });

  it("maps a skipped cycle without an order and keeps the paid cycle", () => {
    const months = buildSubscriptionMonths({
      mode: "QUEUE",
      status: "ACTIVE",
      billingEnabled: true,
      nextBillingAt: "2026-12-22T12:30:20.177Z",
      queue: [
        aQueueItem({ variantId: "a", sku: "VPEA107501", position: 1 }),
        aQueueItem({ variantId: "b", sku: "VORA141201", position: 2 }),
        aQueueItem({ variantId: "c", sku: "PLANNED-3", position: 3 }),
      ],
      cycles: [
        aCycle({ cycleNumber: 1, status: "PAID", sku: "VPEA107501", orderId: "order-1", orderNumber: "UAE-PAID" }),
        aCycle({ cycleNumber: 2, status: "SKIPPED", sku: "VORA141201", orderId: "should-not-link", orderNumber: "SHOULD-NOT-SHOW" }),
      ],
    });
    expect(months[1]).toMatchObject({
      fragrance: "VORA141201",
      payment: "SKIPPED",
      orderId: null,
      orderNumber: null,
      trackHref: null,
      billingDate: null,
    });
    expect(months[0]).toMatchObject({ payment: "PAID", orderNumber: "UAE-PAID", orderId: "order-1" });
    expect(months[2]?.payment).toBe("UPCOMING");
    expect(months[2]?.fragrance).toBe("PLANNED-3");
    render(
      <SubscriptionMonthlyTracker
        detail={agreement({
          billingCycles: [
            aCycle({ cycleNumber: 1, status: "PAID", sku: "VPEA107501", orderId: "order-1", orderNumber: "UAE-PAID" }),
            aCycle({ cycleNumber: 2, status: "SKIPPED", sku: "VORA141201", orderId: "should-not-link", orderNumber: "SHOULD-NOT-SHOW" }),
          ],
        })}
      />,
    );
    // The account's months come from the backend's upcoming list: a skipped month names no fragrance.
    const skippedMonth = trackerMonth(2);
    expect(skippedMonth).toHaveTextContent("Skipped");
    expect(skippedMonth).not.toHaveTextContent("VORA141201");
    expect(skippedMonth).not.toHaveTextContent("SHOULD-NOT-SHOW");
    expect(screen.getByText(/UAE-PAID/)).toBeInTheDocument();
    expect(within(skippedMonth as HTMLElement).queryByRole("link", { name: "Track order" })).toBeNull();
    expect(new Set(screen.getAllByRole("link", { name: "Track order" }).map((link) => link.getAttribute("href"))).size).toBe(1);
  });

  it("cancels only after the irreversible confirmation", async () => {
    apiPost.mockImplementation(async () => {
      current = agreement({
        status: "CANCELLED",
        billingEnabled: false,
        cancelledAt: "2026-11-30T08:00:00.000Z",
        actions: none,
      });
      return current;
    });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Cancel Subscription" }));
    // N3: the optional reason comes first, then a pause is offered (the market allows it).
    expect(screen.getByText("Why are you cancelling? (optional)")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue to cancel" }));
    // U96: plain words, naming the payment that won't be taken, what still arrives, and that it's final.
    expect(screen.getByText(/Your payment on .*2026 won't be taken, and no later ones\./)).toBeInTheDocument();
    expect(screen.getByText(/Boxes you've already paid for still arrive\./)).toBeInTheDocument();
    expect(screen.getByText(/You can't undo this/)).toBeInTheDocument();
    expect(apiPost).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Confirm cancellation" }));
    expect(await screen.findByText("Cancelled")).toBeInTheDocument();
    // The tile says when it ended and that nothing more is charged (not "Not scheduled").
    expect(screen.getByText("CANCELLED ON")).toBeInTheDocument();
    expect(screen.getByText("No further payments are taken.")).toBeInTheDocument();
    expect(screen.queryByText("Not scheduled")).not.toBeInTheDocument();
    // The choice tile no longer counts months to choose (it read "1 of 0 months chosen").
    expect(screen.getByText("This plan has ended, so fragrances can no longer be changed.")).toBeInTheDocument();
    expect(screen.queryByText(/months chosen/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Change the order or the fragrances/)).not.toBeInTheDocument();
    expect(apiPost).toHaveBeenCalledWith(
      "/storefront/subscriptions/sub-1/cancel",
      { zoneCode: "UAE", reason: undefined },
    );
    expect(screen.queryByRole("button", { name: "Cancel Subscription" })).not.toBeInTheDocument();
    expect(trackerMonth(1)).toHaveTextContent("UAE-PAID");
  });

  it("shows the in-progress renewal warning and the backend error without changing status", async () => {
    current = agreement({ renewalChargePending: true });
    apiPost.mockRejectedValue(new ApiClientError(409, { message: "A renewal charge is already in progress." }));
    renderPage();
    expect(await screen.findByText(englishTranslator(RENEWAL_CHARGE_PENDING_WARNING))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Pause Subscription" }));
    fireEvent.click(screen.getByRole("radio", { name: "1 month" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm pause" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("A renewal charge is already in progress.");
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.queryByText(/^Paused /)).not.toBeInTheDocument();
  });

  describe("customer self-service (N5) and the cancel flow (N3)", () => {
    const selfService = {
      pause: { allowed: true, maxMonths: 3, options: [] },
      skip: {
        allowed: true,
        months: [
          { cycleNumber: 2, chargeAt: "2026-11-22T12:30:20.177Z" },
          { cycleNumber: 3, chargeAt: "2026-12-22T12:30:20.177Z" },
          { cycleNumber: 4, chargeAt: "2027-01-22T12:30:20.177Z" },
        ],
      },
      moveDate: { allowed: true, minDays: -2, maxDays: 3 },
    };
    const actions = { ...none, canPause: true, canSkip: true, canCancel: true, selfService };

    it("opens the cancel step from the email's #cancel link, and only when cancelling is offered (F66)", () => {
      Element.prototype.scrollIntoView = () => undefined;
      window.history.replaceState(null, "", "/account/subscription/sub-1#cancel");
      try {
        renderSection({ actions });
        expect(screen.getByText("Why are you cancelling? (optional)")).toBeInTheDocument();
        cleanup();
        renderSection({ actions: { ...actions, canCancel: false } });
        expect(screen.queryByText("Why are you cancelling? (optional)")).not.toBeInTheDocument();
      } finally {
        window.history.replaceState(null, "", "/");
      }
    });

    it("pauses for the chosen number of months and says it resumes by itself", async () => {
      const onPause = vi.fn(async () => undefined);
      renderSection({ actions, onPause });
      fireEvent.click(screen.getByRole("button", { name: "Pause Subscription" }));
      expect(screen.getByText(/resumes by itself at the end/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Confirm pause" })).toBeDisabled();
      expect(screen.getAllByRole("radio")).toHaveLength(3);
      fireEvent.click(screen.getByRole("radio", { name: "2 months" }));
      fireEvent.click(screen.getByRole("button", { name: "Confirm pause" }));
      await waitFor(() => expect(onPause).toHaveBeenCalledWith(2));
    });

    it("previews when the pause ends from the server's clock for the subscription, never the browser's", () => {
      // A QA test clock far from today: the preview is the backend's date, whatever the browser says.
      const options = [
        { months: 1, until: "2031-02-01T09:00:00.000Z" },
        { months: 2, until: "2031-03-01T09:00:00.000Z" },
        { months: 3, until: "2031-04-01T09:00:00.000Z" },
      ];
      renderSection({ actions: { ...actions, selfService: { ...selfService, pause: { ...selfService.pause, options } } } });
      fireEvent.click(screen.getByRole("button", { name: "Pause Subscription" }));
      expect(screen.queryByTestId("pause-end-preview")).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("radio", { name: "2 months" }));
      expect(screen.getByTestId("pause-end-preview")).toHaveTextContent("2031");
      expect(screen.getByTestId("pause-end-preview")).toHaveTextContent(/March/);
    });

    it("skips the month the customer picks among the offered ones", async () => {
      const onSkip = vi.fn(async () => undefined);
      renderSection({ actions, onSkip });
      fireEvent.click(screen.getByRole("button", { name: "Skip Next Month" }));
      // Options are named by their date (22 January 2027 is month 4).
      fireEvent.click(screen.getByRole("radio", { name: /January 2027/ }));
      fireEvent.click(screen.getByRole("button", { name: "Confirm skip" }));
      await waitFor(() => expect(onSkip).toHaveBeenCalledWith(expect.any(String), 4));
    });

    it("moves the payment date only to the offered days", async () => {
      const onMoveDate = vi.fn(async () => undefined);
      renderSection({ actions, onMoveDate, nextBillingAt: "2026-11-22T12:30:20.177Z" });
      fireEvent.click(screen.getByRole("button", { name: "Change Payment Date" }));
      fireEvent.click(screen.getByRole("combobox", { name: "New payment date" }));
      // -2, -1, +1, +2, +3 (no "same day" choice).
      const days = screen.getAllByRole("option");
      expect(days).toHaveLength(5);
      fireEvent.click(days[4]!);
      fireEvent.click(screen.getByRole("button", { name: "Confirm new date" }));
      await waitFor(() => expect(onMoveDate).toHaveBeenCalledWith(3));
    });

    it("hides Change payment date completely when the page gives no move action (hidden for now)", () => {
      renderSection({ actions, nextBillingAt: "2026-11-22T12:30:20.177Z" });
      expect(screen.queryByRole("button", { name: "Change Payment Date" })).not.toBeInTheDocument();
      expect(screen.queryByText("Change payment date")).not.toBeInTheDocument();
      expect(screen.queryByRole("link", { name: "Contact us to change this" })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Skip Next Month" })).toBeInTheDocument();
    });

    it("shows contact us for actions the market keeps for its team; cancel stays open", () => {
      renderSection({
        actions: {
          ...actions,
          selfService: {
            pause: { allowed: false, maxMonths: 3, options: [] },
            skip: { allowed: false, months: [] },
            moveDate: { allowed: false, minDays: 0, maxDays: 0 },
          },
        },
        onMoveDate: async () => undefined,
        nextBillingAt: "2026-11-22T12:30:20.177Z",
      });
      expect(screen.queryByRole("button", { name: "Pause Subscription" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Skip Next Month" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Change Payment Date" })).not.toBeInTheDocument();
      expect(screen.getAllByRole("link", { name: "Contact us to change this" })).toHaveLength(3);
      expect(screen.getByRole("button", { name: "Cancel Subscription" })).toBeEnabled();
    });

    it("asks why, offers one pause instead, then cancels with the reason", async () => {
      const onCancel = vi.fn(async () => undefined);
      renderSection({ actions, onCancel });
      fireEvent.click(screen.getByRole("button", { name: "Cancel Subscription" }));
      fireEvent.click(screen.getByRole("radio", { name: "It costs too much" }));
      fireEvent.change(screen.getByRole("textbox"), { target: { value: "  budget  " } });
      fireEvent.click(screen.getByRole("button", { name: "Continue" }));
      expect(screen.getByText("Would a break suit you better?")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Continue to cancel" }));
      fireEvent.click(screen.getByRole("button", { name: "Confirm cancellation" }));
      await waitFor(() => expect(onCancel).toHaveBeenCalledWith({ reasonCode: "TOO_EXPENSIVE", reason: "budget" }));
    });

    it("the pause offer leads to the pause step instead of cancelling", () => {
      const onCancel = vi.fn(async () => undefined);
      renderSection({ actions, onCancel });
      fireEvent.click(screen.getByRole("button", { name: "Cancel Subscription" }));
      fireEvent.click(screen.getByRole("button", { name: "Continue" }));
      fireEvent.click(screen.getByRole("button", { name: "Pause instead" }));
      expect(screen.getByRole("button", { name: "Confirm pause" })).toBeInTheDocument();
      expect(onCancel).not.toHaveBeenCalled();
    });
  });
});
