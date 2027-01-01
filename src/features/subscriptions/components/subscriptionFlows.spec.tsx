import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/Toaster";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api/apiError";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUiStore } from "@/stores/useUiStore";
import { AccountSubscriptionDetailPageView } from "./AccountSubscriptionDetailPageView";
import { AccountSubscriptionsPageView } from "./AccountSubscriptionsPageView";
import { SubscriptionCheckoutSuccess } from "./SubscriptionCheckoutSuccess";
import { formatMoney } from "@/lib/format/money";
import {
  confirmTestMarket,
  noActions,
  resetTestMarket,
  testSubscriptionSettings,
} from "../testing/subscriptionMarket";
import { aCycle } from "../testing/subscriptionAnswers";

const listMySubscriptions = vi.hoisted(() => vi.fn());
/** QA test clock the list answer carries (null = real time, as in production). */
const listTestClock = vi.hoisted(() => ({ value: null as null | { id: string; name: string; at: string } }));
const listPlanProducts = vi.hoisted(() => vi.fn());
const getMySubscription = vi.hoisted(() => vi.fn());
const getSubscriptionQueue = vi.hoisted(() => vi.fn());
const replaceSubscriptionQueue = vi.hoisted(() => vi.fn());
const changeSelectionMode = vi.hoisted(() => vi.fn());
const cancelSubscription = vi.hoisted(() => vi.fn());
const getSubscriptionConsent = vi.hoisted(() => vi.fn());
const getSubscriptionSettings = vi.hoisted(() => vi.fn());
const listCustomerAddresses = vi.hoisted(() => vi.fn());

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

vi.mock("../api/subscription.api", () => ({
  listMySubscriptions: (...args: unknown[]) => listMySubscriptions(...args),
  listMySubscriptionsView: async (...args: unknown[]) => ({
    items: await listMySubscriptions(...args),
    clockNow: listTestClock.value?.at ?? null,
    testClock: listTestClock.value,
  }),
  listPlanProducts: (...args: unknown[]) => listPlanProducts(...args),
  getMySubscription: (...args: unknown[]) => getMySubscription(...args),
  getSubscriptionQueue: (...args: unknown[]) => getSubscriptionQueue(...args),
  replaceSubscriptionQueue: (...args: unknown[]) => replaceSubscriptionQueue(...args),
  changeSelectionMode: (...args: unknown[]) => changeSelectionMode(...args),
  cancelSubscription: (...args: unknown[]) => cancelSubscription(...args),
  getSubscriptionConsent: (...args: unknown[]) => getSubscriptionConsent(...args),
  getSubscriptionSettings: (...args: unknown[]) => getSubscriptionSettings(...args),
}));

vi.mock("@/features/account/api/customerAccount.service", () => ({
  listCustomerAddresses: (...args: unknown[]) => listCustomerAddresses(...args),
}));

function renderWith(node: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      {node}
      <Toaster />
    </QueryClientProvider>,
  );
}

const shared = {
  planId: "plan",
  planCode: "MONTHLY_65",
  planName: "Scent Club Monthly",
  planVersionId: "ver",
  versionNumber: 1,
  amount: "65.00",
  currencyCode: "AED",
  intervalUnit: "MONTH",
  intervalCount: 1,
  billingEnabled: false,
  nextBillingAt: null,
  registeredAt: "2026-10-19T00:00:00.000Z",
  planStatus: "PUBLISHED",
};

function agreement(overrides: Record<string, unknown> = {}) {
  return {
    ...shared,
    id: "sub-1",
    selectionMode: "QUEUE",
    status: "ACTIVE",
    audience: "MEN",
    billable: true,
    queue: [
      { variantId: "a", sku: "A", position: 1, quantity: 1 },
      { variantId: "b", sku: "B", position: 2, quantity: 1 },
      { variantId: "c", sku: "C", position: 3, quantity: 1 },
    ],
    consent: null,
    provisionalPreview: null,
    actions: noActions(),
    ...overrides,
  };
}

describe("account subscriptions", () => {
  beforeEach(() => {
    getSubscriptionConsent.mockResolvedValue({ available: false, version: null, text: null, publishedAt: null });
    getSubscriptionSettings.mockResolvedValue(testSubscriptionSettings());
    listCustomerAddresses.mockResolvedValue([]);
    confirmTestMarket();
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    sessionStorage.clear();
    useAuthStore.getState().reset();
    resetTestMarket();
  });

  it("lists two agreements on the same plan as separate cards", async () => {
    listMySubscriptions.mockResolvedValue([
      { ...shared, id: "one", selectionMode: "QUEUE", status: "PENDING_ACTIVATION" },
      { ...shared, id: "two", selectionMode: "SURPRISE", status: "CANCELLED" },
    ]);
    renderWith(<AccountSubscriptionsPageView />);
    expect(await screen.findByText("Pending activation")).toBeInTheDocument();
    expect(within(screen.getAllByRole("listitem")[1]!).getByText("Cancelled")).toBeInTheDocument();
    // Cards show the plan name, never the internal code.
    expect(screen.getAllByText("Scent Club Monthly")).toHaveLength(2);
    expect(screen.queryByText("MONTHLY_65")).not.toBeInTheDocument();
    expect(listMySubscriptions).toHaveBeenCalledWith("UAE");
    expect(screen.getByRole("link", { name: "New subscription" })).toBeInTheDocument();
  });

  it("says only the chosen tab is empty when the customer has other subscriptions", async () => {
    listMySubscriptions.mockResolvedValue([{ ...shared, id: "one", selectionMode: "QUEUE", status: "ACTIVE" }]);
    renderWith(<AccountSubscriptionsPageView />);
    fireEvent.click(await screen.findByRole("tab", { name: /Pending/ }));
    expect(screen.getByText(/You have no pending subscriptions in this market\./)).toBeInTheDocument();
    expect(screen.queryByText(/You have no subscriptions in this market\./)).not.toBeInTheDocument();

    cleanup();
    listMySubscriptions.mockResolvedValue([{ ...shared, id: "one", selectionMode: "QUEUE", status: "CANCELLED" }]);
    renderWith(<AccountSubscriptionsPageView />);
    fireEvent.click(await screen.findByRole("tab", { name: /Active/ }));
    expect(screen.getByText(/You have no active subscriptions in this market\./)).toBeInTheDocument();
  });

  it("has a tab for every status, so the numbers add up to All", async () => {
    listMySubscriptions.mockResolvedValue([
      { ...shared, id: "one", planName: "Running box", selectionMode: "QUEUE", status: "ACTIVE" },
      { ...shared, id: "two", planName: "Resting box", selectionMode: "QUEUE", status: "PAUSED" },
      { ...shared, id: "three", planName: "Old box", selectionMode: "QUEUE", status: "CANCELLED" },
      { ...shared, id: "four", planName: "Older box", selectionMode: "QUEUE", status: "CANCELLED" },
    ]);
    renderWith(<AccountSubscriptionsPageView />);
    await screen.findByText("Running box");
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "All 4",
      "Active 1",
      "Pending 0",
      "Paused 1",
      "Cancelled 2",
    ]);
    fireEvent.click(screen.getByRole("tab", { name: /Cancelled/ }));
    expect(screen.getByText("Old box")).toBeInTheDocument();
    expect(screen.getByText("Older box")).toBeInTheDocument();
    expect(screen.queryByText("Running box")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Paused/ }));
    expect(screen.getByText("Resting box")).toBeInTheDocument();
    expect(screen.queryByText("Old box")).not.toBeInTheDocument();
  });

  it("writes every price with the dirham sign, never AED beside it", async () => {
    listMySubscriptions.mockResolvedValue([{ ...shared, id: "one", selectionMode: "QUEUE", status: "ACTIVE" }]);
    renderWith(<AccountSubscriptionsPageView />);
    const card = (await screen.findAllByRole("listitem"))[0]!;
    expect(within(card).getByText("Monthly price").nextElementSibling).toHaveTextContent(formatMoney(shared.amount, "AED"));
    expect(card).not.toHaveTextContent("AED");
    cleanup();
    renderWith(
      <SubscriptionCheckoutSuccess
        planName="Scent Club Monthly"
        currencyCode="AED"
        monthlyTotal="65.00"
        nextChargeAmount="60.00"
        nextBillingAt="2027-01-16T00:00:00.000Z"
        subscriptionId="one"
      />,
    );
    expect(screen.getByText(formatMoney("65.00", "AED"))).toBeInTheDocument();
    expect(screen.getByText(formatMoney("60.00", "AED"))).toBeInTheDocument();
    expect(screen.queryByText(/AED/)).not.toBeInTheDocument();
  });

  it("shows one empty block, without counters or filters, when the customer has none", async () => {
    listMySubscriptions.mockResolvedValue([]);
    renderWith(<AccountSubscriptionsPageView />);
    expect(await screen.findByText(/You have no subscriptions in this market\./)).toBeInTheDocument();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
    expect(screen.queryByText("Active")).not.toBeInTheDocument();
    // One way to the plans, not three.
    expect(screen.queryByRole("link", { name: "New subscription" })).not.toBeInTheDocument();
  });

  it("shows the test clock banner only when the subscription runs on a QA test clock", async () => {
    listMySubscriptions.mockResolvedValue([{ ...shared, id: "one", selectionMode: "QUEUE", status: "ACTIVE" }]);
    listTestClock.value = { id: "clock-1", name: "TC2 pause", at: "2027-03-01T09:00:00.000Z" };
    renderWith(<AccountSubscriptionsPageView />);
    const banner = await screen.findByTestId("subscription-test-clock-banner");
    expect(banner).toHaveTextContent("TC2 pause");
    expect(banner).toHaveTextContent("2027");
    listTestClock.value = null;
    cleanup();
    renderWith(<AccountSubscriptionsPageView />);
    expect(await screen.findByText("Scent Club Monthly")).toBeInTheDocument();
    expect(screen.queryByTestId("subscription-test-clock-banner")).not.toBeInTheDocument();
  });

  it("keeps an existing subscriber's list but offers no new sign-up when the market switched sign-ups off", async () => {
    getSubscriptionSettings.mockResolvedValue(testSubscriptionSettings({ enabled: false }));
    listMySubscriptions.mockResolvedValue([{ ...shared, id: "one", selectionMode: "QUEUE", status: "ACTIVE" }]);
    renderWith(<AccountSubscriptionsPageView />);
    expect(await screen.findByText("Scent Club Monthly")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "New subscription" })).not.toBeInTheDocument();
  });

  it("waits for the address's market and never calls with a market saved on an earlier visit", async () => {
    useUiStore.getState().selectMarket("KWT", { zoneCode: "KWT", countryCode: "KW", currencyCode: "KWD" });
    listMySubscriptions.mockResolvedValue([]);
    renderWith(<AccountSubscriptionsPageView />);
    await waitFor(() => expect(screen.getByRole("status")).toBeInTheDocument());
    expect(listMySubscriptions).not.toHaveBeenCalled();
    expect(getSubscriptionSettings).not.toHaveBeenCalled();
  });

  it("shows a reload action when the market list offers no market here", async () => {
    useUiStore.getState().failMarketResolution();
    renderWith(<AccountSubscriptionDetailPageView id="sub-1" />);
    expect(await screen.findByText("We couldn’t confirm this site’s market")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reload page" })).toBeInTheDocument();
    expect(getMySubscription).not.toHaveBeenCalled();
  });

  it("answers a market mismatch with its own state and a reload action", async () => {
    getMySubscription.mockRejectedValue(
      new ApiClientError(
        409,
        { code: "STOREFRONT_MARKET_MISMATCH", message: "Wrong market." },
        undefined,
        { requestedZoneCode: "UAE", servedZoneCode: "KSA" },
      ),
    );
    renderWith(<AccountSubscriptionDetailPageView id="sub-1" />);
    expect(await screen.findByText("This page was opened for another market")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reload page" })).toBeInTheDocument();
    expect(screen.queryByText("Wrong market.")).not.toBeInTheDocument();
  });

  it("changes the picks in a sheet, month by month, keeping paid months in place (U137)", async () => {
    getMySubscription.mockResolvedValue(agreement({ actions: { ...noActions(), canEditQueue: true, canChangeMode: true } }));
    getSubscriptionQueue.mockResolvedValue({
      selectionMode: "QUEUE",
      provisional: false,
      allocated: true,
      lockedThroughCycle: 1,
      items: [
        { variantId: "a", sku: "A", position: 1, quantity: 1 },
        { variantId: "b", sku: "B", position: 2, quantity: 1 },
        { variantId: "c", sku: "C", position: 3, quantity: 1 },
      ],
    });
    listPlanProducts.mockResolvedValue([
      { variantId: "a", productId: "p", sku: "A", name: "Alpha" },
      { variantId: "b", productId: "p", sku: "B", name: "Beta" },
      { variantId: "c", productId: "p", sku: "C", name: "Gamma" },
    ]);
    replaceSubscriptionQueue.mockResolvedValue({ selectionMode: "QUEUE", provisional: false, allocated: true, items: [], lockedThroughCycle: 1 });
    changeSelectionMode.mockResolvedValue({});
    renderWith(<AccountSubscriptionDetailPageView id="sub-1" />);
    // The tile says where the choice stands; no inline editor or "queue" wording on the page.
    expect(await screen.findByText(/^2 of \d+ months chosen$/)).toBeInTheDocument();
    expect(screen.queryByText(/queue/i)).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Change your picks" }));
    const sheet = within(await screen.findByRole("dialog"));
    // Month 1 is paid: shown with its month, no controls; the picks name their months.
    expect(sheet.queryByRole("button", { name: /Move Alpha/ })).not.toBeInTheDocument();
    expect(await sheet.findByRole("button", { name: "Move Beta to an earlier month" })).toBeDisabled();
    expect(sheet.getByRole("button", { name: "Move Gamma to a later month" })).toBeDisabled();
    // Nothing to save until something changes.
    expect(sheet.queryByRole("button", { name: "Save your picks" })).not.toBeInTheDocument();
    fireEvent.click(sheet.getByRole("button", { name: "Move Gamma to an earlier month" }));
    fireEvent.click(sheet.getByRole("button", { name: "Save your picks" }));
    await waitFor(() => expect(replaceSubscriptionQueue).toHaveBeenCalledWith("sub-1", "UAE", ["a", "c", "b"]));
    expect(await screen.findByText("Your picks are saved.")).toBeInTheDocument();
    // U132: one entry point that explains the change, then confirms it.
    fireEvent.click(screen.getByRole("button", { name: "Change how fragrances are chosen" }));
    fireEvent.click(screen.getByRole("radio", { name: /^Surprise me/ }));
    expect(screen.getByText(/^The change starts with your (box on|next box)/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Switch to Surprise me" }));
    await waitFor(() => expect(changeSelectionMode).toHaveBeenCalledWith("sub-1", "UAE", "SURPRISE", undefined));
  });

  it("year 2: counts and picks this year's months, and offers last year's fragrances again", async () => {
    getMySubscription.mockResolvedValue(
      agreement({
        actions: { ...noActions(), canEditQueue: true },
        planYear: { number: 2, firstCycle: 13, lastCycle: 24 },
        billingCycles: [
          ...Array.from({ length: 12 }, (_, index) =>
            aCycle({ cycleNumber: index + 1, status: "PAID", variantId: "a", name: "Alpha", orderId: `o-${index + 1}` }),
          ),
          aCycle({ cycleNumber: 13, status: "PAID", variantId: "b", name: "Beta", orderId: "o-13" }),
        ],
        upcomingMonths: Array.from({ length: 11 }, (_, index) => ({
          status: "UPCOMING",
          cycleNumber: index + 14,
          date: new Date(Date.UTC(2028, index, 16)).toISOString(),
          fragrance: null,
        })),
      }),
    );
    getSubscriptionQueue.mockResolvedValue({
      selectionMode: "QUEUE",
      provisional: false,
      allocated: true,
      lockedThroughCycle: 13,
      planYear: { number: 2, firstCycle: 13, lastCycle: 24 },
      lockedItems: 0,
      items: [{ variantId: "c", sku: "C", position: 1, quantity: 1 }],
    });
    listPlanProducts.mockResolvedValue([
      { variantId: "a", productId: "p", sku: "A", name: "Alpha" },
      { variantId: "b", productId: "p", sku: "B", name: "Beta" },
      { variantId: "c", productId: "p", sku: "C", name: "Gamma" },
    ]);
    replaceSubscriptionQueue.mockResolvedValue({ selectionMode: "QUEUE", provisional: false, allocated: true, items: [], lockedThroughCycle: 13 });
    renderWith(<AccountSubscriptionDetailPageView id="sub-1" />);
    expect(await screen.findByText("1 of 11 months chosen")).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Change your picks" }));
    const sheet = within(await screen.findByRole("dialog"));
    // This year's box is shown as paid and can't be picked again; last year's fragrance can.
    expect((await sheet.findAllByText("Beta"))[0]!.closest("li")).toHaveTextContent("Paid");
    expect(sheet.queryByRole("button", { name: "Add Beta" })).not.toBeInTheDocument();
    fireEvent.click(sheet.getByRole("button", { name: "Add Alpha" }));
    fireEvent.click(sheet.getByRole("button", { name: "Save your picks" }));
    await waitFor(() => expect(replaceSubscriptionQueue).toHaveBeenCalledWith("sub-1", "UAE", ["c", "a"]));
  });

  it("names a locked month whose box was fully refunded as refunded in the picks sheet, not paid", async () => {
    getMySubscription.mockResolvedValue(
      agreement({
        actions: { ...noActions(), canEditQueue: true },
        billingCycles: [
          aCycle({
            cycleNumber: 1,
            status: "PAID",
            variantId: "a",
            orderId: "o-1",
            customerState: { progressStep: null, stopped: "REFUNDED", active: false, note: null, payable: false, primaryAction: "VIEW" },
          }),
          aCycle({ cycleNumber: 2, status: "PAID", variantId: "b", orderId: "o-2" }),
        ],
      }),
    );
    getSubscriptionQueue.mockResolvedValue({
      selectionMode: "QUEUE",
      provisional: false,
      allocated: true,
      lockedThroughCycle: 2,
      items: [
        { variantId: "a", sku: "A", position: 1, quantity: 1 },
        { variantId: "b", sku: "B", position: 2, quantity: 1 },
        { variantId: "c", sku: "C", position: 3, quantity: 1 },
      ],
    });
    listPlanProducts.mockResolvedValue([
      { variantId: "a", productId: "p", sku: "A", name: "Alpha" },
      { variantId: "b", productId: "p", sku: "B", name: "Beta" },
      { variantId: "c", productId: "p", sku: "C", name: "Gamma" },
    ]);
    renderWith(<AccountSubscriptionDetailPageView id="sub-1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Change your picks" }));
    const sheet = within(await screen.findByRole("dialog"));
    // The month keeps its place in the list (the cycle is paid); its label says what its tile says.
    // (Each fragrance is also in the list to add from, below: the month rows come first.)
    const alpha = (await sheet.findAllByText("Alpha"))[0]!.closest("li") as HTMLElement;
    expect(alpha).toHaveTextContent("Refunded");
    expect(alpha).not.toHaveTextContent("Paid");
    expect(sheet.getAllByText("Beta")[0]!.closest("li")).toHaveTextContent("Paid");
  });

  it("switches Surprise me to Pick my own with the fragrances chosen in the same step (U132)", async () => {
    getMySubscription.mockResolvedValue(
      agreement({ selectionMode: "SURPRISE", queue: [], actions: { ...noActions(), canChangeMode: true } }),
    );
    listPlanProducts.mockResolvedValue([
      { variantId: "a", productId: "p", sku: "A", name: "Alpha" },
      { variantId: "b", productId: "p", sku: "B", name: "Beta" },
    ]);
    changeSelectionMode.mockResolvedValue({});
    renderWith(<AccountSubscriptionDetailPageView id="sub-1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Change how fragrances are chosen" }));
    fireEvent.click(screen.getByRole("radio", { name: /^Pick my own/ }));
    const switchButton = screen.getByRole("button", { name: "Switch to Pick my own" });
    // Nothing chosen yet: the switch waits, and says why.
    expect(switchButton).toBeDisabled();
    expect(screen.getByText("Choose at least one fragrance to switch.")).toBeInTheDocument();
    // Each button names its fragrance; picks are labelled by the box month they go to.
    fireEvent.click(await screen.findByRole("button", { name: "Add Beta" }));
    fireEvent.click(screen.getByRole("button", { name: "Add Alpha" }));
    expect(screen.getByText(/^2 of \d+ chosen$/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Remove Beta from your \w+ box$/ })).toBeInTheDocument();
    await waitFor(() => expect(switchButton).toBeEnabled());
    fireEvent.click(switchButton);
    // The list goes with the switch, in the order chosen.
    await waitFor(() => expect(changeSelectionMode).toHaveBeenCalledWith("sub-1", "UAE", "QUEUE", ["b", "a"]));
  });

  it("finding 7: a box whose order was cancelled is not shown as sent, so its fragrance can be picked again", async () => {
    getMySubscription.mockResolvedValue(
      agreement({
        selectionMode: "SURPRISE",
        queue: [],
        actions: { ...noActions(), canChangeMode: true },
        billingCycles: [
          // Month 1 paid for Alpha, but staff cancelled its order; month 2 sent Beta.
          aCycle({ cycleNumber: 1, status: "PAID", variantId: "a", orderId: "o-1", boxCancelled: true }),
          aCycle({ cycleNumber: 2, status: "PAID", variantId: "b", orderId: "o-2" }),
        ],
      }),
    );
    listPlanProducts.mockResolvedValue([
      { variantId: "a", productId: "p", sku: "A", name: "Alpha" },
      { variantId: "b", productId: "p", sku: "B", name: "Beta" },
    ]);
    renderWith(<AccountSubscriptionDetailPageView id="sub-1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Change how fragrances are chosen" }));
    fireEvent.click(screen.getByRole("radio", { name: /^Pick my own/ }));
    // Alpha never reached the customer: it can be added. Beta was sent: it says when.
    expect(await screen.findByRole("button", { name: "Add Alpha" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add Beta" })).not.toBeInTheDocument();
    expect(screen.getAllByText(/^Sent in /)).toHaveLength(1);
  });

  it("finding 8: a pause with no end still shows the whole 12-month plan", async () => {
    // Payment retries used up: paused with no end date. December paid, January failed.
    getMySubscription.mockResolvedValue(
      agreement({
        selectionMode: "SURPRISE",
        status: "PAUSED",
        nextChargeAt: null,
        actions: noActions(),
        billingCycles: [
          aCycle({ cycleNumber: 1, status: "PAID", variantId: "a", orderId: "o-1" }),
          aCycle({ cycleNumber: 2, status: "FAILED", variantId: "b" }),
        ],
        upcomingMonths: Array.from({ length: 10 }, (_, index) => ({
          status: "AFTER_RESUME",
          cycleNumber: index + 3,
          date: null,
          fragrance: null,
        })),
      }),
    );
    renderWith(<AccountSubscriptionDetailPageView id="sub-1" />);
    // Before the fix: "1 of 2 months" and only December and January.
    expect(await screen.findByText("1 of 12 months")).toBeInTheDocument();
    expect(screen.getByText("Box 3")).toBeInTheDocument();
    expect(screen.getByText("Box 12")).toBeInTheDocument();
    expect(screen.getAllByText("Date set when resumed")).toHaveLength(10);
    expect(screen.getByText("Paused. Your next box gets its date when the subscription is resumed.")).toBeInTheDocument();
  });

  it("explains SUB_CYCLE_LOCKED and reloads the queue", async () => {
    getMySubscription.mockResolvedValue(agreement({ actions: { ...noActions(), canEditQueue: true } }));
    getSubscriptionQueue.mockResolvedValue({
      selectionMode: "QUEUE",
      provisional: false,
      allocated: true,
      lockedThroughCycle: 0,
      items: [
        { variantId: "a", sku: "A", position: 1, quantity: 1 },
        { variantId: "b", sku: "B", position: 2, quantity: 1 },
      ],
    });
    listPlanProducts.mockResolvedValue([]);
    replaceSubscriptionQueue.mockRejectedValue(
      new ApiClientError(409, { code: "SUB_CYCLE_LOCKED", message: "Locked." }, undefined, { cycleNumber: 2 }),
    );
    renderWith(<AccountSubscriptionDetailPageView id="sub-1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Change your picks" }));
    fireEvent.click(await screen.findByRole("button", { name: "Move A to a later month" }));
    fireEvent.click(screen.getByRole("button", { name: "Save your picks" }));
    expect(await screen.findByText(/^Month 2 is already being charged or paid, so it can’t change\./)).toBeInTheDocument();
    await waitFor(() => expect(getSubscriptionQueue.mock.calls.length).toBeGreaterThan(1));
  });

  it("hides the queue and mode editors without their flags", async () => {
    getMySubscription.mockResolvedValue(agreement());
    renderWith(<AccountSubscriptionDetailPageView id="sub-1" />);
    expect(await screen.findByText("Active")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change your picks" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Switch to/ })).not.toBeInTheDocument();
    expect(getSubscriptionQueue).not.toHaveBeenCalled();
  });

  it("links a pending agreement to its checkout instead of a card form", async () => {
    getMySubscription.mockResolvedValue(
      agreement({ status: "PENDING_ACTIVATION", actions: { ...noActions(), canContinueCheckout: true, canCancel: true } }),
    );
    renderWith(<AccountSubscriptionDetailPageView id="sub-1" />);
    const link = await screen.findByRole("link", { name: "Continue checkout" });
    expect(link).toHaveAttribute("href", "/subscriptions/MONTHLY_65/checkout?agreement=sub-1");
    expect(screen.queryByRole("button", { name: "Save card" })).not.toBeInTheDocument();
  });

  it("words a held renewal, never showing the raw reason code", async () => {
    getMySubscription.mockResolvedValue(
      agreement({
        renewal: { state: "HELD", heldReason: "CARD_UNUSABLE", nextAttemptAt: null },
      }),
    );
    renderWith(<AccountSubscriptionDetailPageView id="sub-1" />);
    expect(
      await screen.findByText("Your renewal is on hold: the saved card can’t be used. Please change your payment card."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/CARD_UNUSABLE/)).not.toBeInTheDocument();
  });

  it("renders a legacy agreement without an audience or pinned schedule", async () => {
    getMySubscription.mockResolvedValue(
      agreement({
        id: "legacy",
        selectionMode: "SURPRISE",
        audience: null,
        status: "PENDING_ACTIVATION",
        billable: false,
        queue: [],
        surpriseSchedule: null,
        provisionalPreview: {
          provisional: true,
          allocated: false,
          source: "PROVISIONAL_POOL",
          variant: { variantId: "pool", productId: "p", sku: "POOL", name: "Hidden pool rose" },
        },
      }),
    );
    renderWith(<AccountSubscriptionDetailPageView id="legacy" />);
    expect(await screen.findByText("No audience is saved on this agreement.")).toBeInTheDocument();
    expect(screen.queryByText("Hidden pool rose")).not.toBeInTheDocument();
    expect(screen.queryByText("POOL")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change how fragrances are chosen" })).not.toBeInTheDocument();
  });
});
