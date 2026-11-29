import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api/apiError";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUiStore } from "@/stores/useUiStore";
import { AccountSubscriptionDetailPageView } from "./AccountSubscriptionDetailPageView";
import { AccountSubscriptionsPageView } from "./AccountSubscriptionsPageView";
import {
  confirmTestMarket,
  noActions,
  resetTestMarket,
  testSubscriptionSettings,
} from "../testing/subscriptionMarket";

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
  return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>);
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
    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    // Cards show the plan name, never the internal code.
    expect(screen.getAllByText("Scent Club Monthly")).toHaveLength(2);
    expect(screen.queryByText("MONTHLY_65")).not.toBeInTheDocument();
    expect(listMySubscriptions).toHaveBeenCalledWith("UAE");
    expect(screen.getByRole("link", { name: "New subscription" })).toBeInTheDocument();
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

  it("edits the queue of an active subscription from canEditQueue and keeps locked months in place", async () => {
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
    expect(await screen.findByText("Months 1 to 1 are charged, paid or skipped and stay as they are.")).toBeInTheDocument();
    expect(screen.getByText("Locked")).toBeInTheDocument();
    // Month 1 has no controls; month 2 cannot move up into it.
    const ups = screen.getAllByRole("button", { name: "Up" });
    expect(ups).toHaveLength(2);
    expect(ups[0]).toBeDisabled();
    fireEvent.click(ups[1]!);
    fireEvent.click(screen.getByRole("button", { name: "Save queue" }));
    await waitFor(() => expect(replaceSubscriptionQueue).toHaveBeenCalledWith("sub-1", "UAE", ["a", "c", "b"]));
    fireEvent.click(screen.getByRole("button", { name: "Switch to Surprise me" }));
    await waitFor(() => expect(changeSelectionMode).toHaveBeenCalledWith("sub-1", "UAE", "SURPRISE"));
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
    fireEvent.click((await screen.findAllByRole("button", { name: "Down" }))[0]!);
    fireEvent.click(screen.getByRole("button", { name: "Save queue" }));
    expect(
      await screen.findByText("Month 2 is already being charged or paid, so it can’t change. Your queue has been refreshed."),
    ).toBeInTheDocument();
    await waitFor(() => expect(getSubscriptionQueue.mock.calls.length).toBeGreaterThan(1));
  });

  it("hides the queue and mode editors without their flags", async () => {
    getMySubscription.mockResolvedValue(agreement());
    renderWith(<AccountSubscriptionDetailPageView id="sub-1" />);
    expect(await screen.findByText("Active")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save queue" })).not.toBeInTheDocument();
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

  it("words events, never showing the raw type, and shows the actor's reason as text", async () => {
    getMySubscription.mockResolvedValue(
      agreement({
        events: [
          { id: "e1", eventType: "RENEWAL_HELD", fromStatus: null, toStatus: null, reason: "Card expired", createdAt: "2026-11-01T10:00:00.000Z" },
          { id: "e2", eventType: "SOMETHING_NEW", fromStatus: null, toStatus: null, reason: null, createdAt: "2026-11-02T10:00:00.000Z" },
        ],
        renewal: { state: "HELD", heldReason: "CARD_UNUSABLE", nextAttemptAt: null },
      }),
    );
    renderWith(<AccountSubscriptionDetailPageView id="sub-1" />);
    expect(await screen.findByText("Renewal on hold")).toBeInTheDocument();
    expect(screen.getByText("Card expired")).toBeInTheDocument();
    expect(screen.getByText("Subscription updated")).toBeInTheDocument();
    expect(
      screen.getByText("Your renewal is on hold: the saved card can’t be used. Please change your payment card."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/RENEWAL_HELD|SOMETHING_NEW|CARD_UNUSABLE/)).not.toBeInTheDocument();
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
    expect(screen.queryByRole("button", { name: "Switch to Surprise me" })).not.toBeInTheDocument();
  });
});
