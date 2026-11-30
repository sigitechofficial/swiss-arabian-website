import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/stores/useAuthStore";
import { confirmTestMarket, resetTestMarket, testSubscriptionSettings } from "../testing/subscriptionMarket";
import { SubscriptionsPageView } from "./SubscriptionsPageView";

const listSubscriptionPlans = vi.hoisted(() => vi.fn());
const listPlanProducts = vi.hoisted(() => vi.fn());
const getMySubscription = vi.hoisted(() => vi.fn());
const getSubscriptionSettings = vi.hoisted(() => vi.fn());
const routerPush = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPush }),
  usePathname: () => "/subscriptions/A",
}));

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

vi.mock("../api/subscription.api", () => ({
  listSubscriptionPlans: (...args: unknown[]) => listSubscriptionPlans(...args),
  listPlanProducts: (...args: unknown[]) => listPlanProducts(...args),
  getMySubscription: (...args: unknown[]) => getMySubscription(...args),
  getSubscriptionSettings: (...args: unknown[]) => getSubscriptionSettings(...args),
}));

function renderPage(lockedPlanCode?: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <SubscriptionsPageView lockedPlanCode={lockedPlanCode} />
    </QueryClientProvider>,
  );
}

describe("subscription landing", () => {
  beforeEach(() => {
    routerPush.mockReset();
    listPlanProducts.mockReset();
    listPlanProducts.mockResolvedValue([]);
    listSubscriptionPlans.mockReset();
    getMySubscription.mockReset();
    getSubscriptionSettings.mockReset();
    getSubscriptionSettings.mockResolvedValue(testSubscriptionSettings());
  });

  afterEach(() => {
    cleanup();
    sessionStorage.clear();
    useAuthStore.getState().reset();
    useAuthStore.getState().setBootstrapped(false);
    resetTestMarket();
  });

  it("renders every published plan fee from the API", async () => {
    confirmTestMarket();
    listSubscriptionPlans.mockResolvedValue([
      {
        planCode: "A",
        name: "One",
        description: "First",
        amount: "65.00",
        currencyCode: "AED",
        intervalUnit: "MONTH",
        intervalCount: 1,
        versionNumber: 1,
        publishedAt: "2026-10-19T00:00:00.000Z",
      },
      {
        planCode: "B",
        name: "Two",
        description: null,
        amount: "100.00",
        currencyCode: "AED",
        intervalUnit: "MONTH",
        intervalCount: 1,
        versionNumber: 1,
        publishedAt: "2026-10-19T00:00:00.000Z",
      },
      {
        planCode: "C",
        name: "Three",
        description: null,
        amount: "150.00",
        currencyCode: "AED",
        intervalUnit: "MONTH",
        intervalCount: 1,
        versionNumber: 1,
        publishedAt: "2026-10-19T00:00:00.000Z",
      },
      {
        planCode: "D",
        name: "Four",
        description: null,
        amount: "220.00",
        currencyCode: "AED",
        intervalUnit: "MONTH",
        intervalCount: 1,
        versionNumber: 1,
        publishedAt: "2026-10-19T00:00:00.000Z",
      },
    ]);
    renderPage();
    // U73: each plan card states its monthly total once ("AED 65.00 / month").
    expect(await screen.findByText("AED 65.00 / month")).toBeInTheDocument();
    expect(screen.getByText("AED 220.00 / month")).toBeInTheDocument();
    expect(screen.getAllByText(/Shipping included/).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Subscribe now" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /One/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Four/ })).toBeInTheDocument();
    expect(screen.queryByText(/1449/)).not.toBeInTheDocument();
    expect(screen.queryByText(/% off/i)).not.toBeInTheDocument();
    expect(listSubscriptionPlans).toHaveBeenCalledWith("UAE");
  });

  it("loads Men and Women pools and removes a pick the new audience does not include", async () => {
    confirmTestMarket();
    listSubscriptionPlans.mockResolvedValue([
      {
        planCode: "A",
        name: "One",
        description: null,
        amount: "65.00",
        currencyCode: "AED",
        intervalUnit: "MONTH",
        intervalCount: 1,
        versionNumber: 1,
        publishedAt: "2026-10-19T00:00:00.000Z",
      },
    ]);
    listPlanProducts.mockImplementation(async (_plan: string, zone: string, audience: string) => {
      expect(zone).toBe("UAE");
      if (audience === "WOMEN") {
        return [{ variantId: "uni", productId: "p", sku: "UNI", name: "Amber" }];
      }
      return [
        { variantId: "men", productId: "p", sku: "MEN", name: "Vetiver" },
        { variantId: "uni", productId: "p", sku: "UNI", name: "Amber" },
      ];
    });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Pick my own 12" }));
    expect(await screen.findByText("Vetiver")).toBeInTheDocument();
    expect(screen.getByText("Amber")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Add to queue" })[0]!);
    fireEvent.click(screen.getByRole("button", { name: "Women" }));
    expect(await screen.findByText(/not available for this audience/)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Vetiver")).not.toBeInTheDocument());
    expect(screen.getByText("Amber")).toBeInTheDocument();
    expect(listPlanProducts).toHaveBeenCalledWith("A", "UAE", "WOMEN");
  });

  it("restores a saved audience on the landing page", async () => {
    confirmTestMarket();
    sessionStorage.setItem(
      "sa-sub-draft:A",
      JSON.stringify({ mode: "SURPRISE", selected: [], audience: "WOMEN" }),
    );
    listSubscriptionPlans.mockResolvedValue([
      {
        planCode: "A",
        name: "One",
        description: null,
        amount: "65.00",
        currencyCode: "AED",
        intervalUnit: "MONTH",
        intervalCount: 1,
        versionNumber: 1,
        publishedAt: "2026-10-19T00:00:00.000Z",
      },
    ]);
    listPlanProducts.mockResolvedValue([]);
    renderPage();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Women" })).toHaveAttribute("aria-pressed", "true"),
    );
  });

  it("opens one plan on the new design and does not offer another plan", async () => {
    confirmTestMarket();
    listSubscriptionPlans.mockResolvedValue([
      {
        planCode: "A",
        name: "One",
        description: null,
        amount: "65.00",
        currencyCode: "AED",
        intervalUnit: "MONTH",
        intervalCount: 1,
        versionNumber: 1,
        publishedAt: "2026-10-19T00:00:00.000Z",
      },
      {
        planCode: "B",
        name: "Two",
        description: null,
        amount: "100.00",
        currencyCode: "AED",
        intervalUnit: "MONTH",
        intervalCount: 1,
        versionNumber: 1,
        publishedAt: "2026-10-19T00:00:00.000Z",
      },
    ]);
    renderPage("A");
    expect(await screen.findByText("One")).toBeInTheDocument();
    expect(screen.queryByText("Which plan?")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Two/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Subscribe now" })).toBeInTheDocument();
  });

  it("sends the locked plan to subscription checkout without a card step", async () => {
    useAuthStore.setState({
      isAuthenticated: true,
      bootstrapped: true,
      user: { id: "c", email: "a@b.c" },
    });
    confirmTestMarket();
    sessionStorage.setItem(
      "sa-sub-draft:A",
      JSON.stringify({ mode: "SURPRISE", selected: [], audience: "WOMEN" }),
    );
    listSubscriptionPlans.mockResolvedValue([
      {
        planCode: "A",
        name: "One",
        description: null,
        amount: "65.00",
        currencyCode: "AED",
        shippingMode: "EXTRA_FIXED",
        shippingAmount: "10.00",
        monthlyTotal: "75.00",
        intervalUnit: "MONTH",
        intervalCount: 1,
        versionNumber: 1,
        publishedAt: "2026-10-19T00:00:00.000Z",
      },
    ]);
    renderPage("A");
    fireEvent.click(await screen.findByRole("button", { name: "Subscribe now" }));
    expect(routerPush).toHaveBeenCalledWith("/subscriptions/A/checkout");
    expect(screen.queryByText("Card payment")).not.toBeInTheDocument();
  });

  it("shows fragrances again when the saved agreement was cancelled", async () => {
    useAuthStore.setState({
      isAuthenticated: true,
      bootstrapped: true,
      user: { id: "c", email: "a@b.c" },
    });
    confirmTestMarket();
    sessionStorage.setItem("sa-sub-agreement:A", "old-agreement");
    getMySubscription.mockResolvedValue({ id: "old-agreement", status: "CANCELLED", planCode: "A" });
    listSubscriptionPlans.mockResolvedValue([
      {
        planCode: "A",
        name: "One",
        description: null,
        amount: "65.00",
        currencyCode: "AED",
        intervalUnit: "MONTH",
        intervalCount: 1,
        versionNumber: 1,
        publishedAt: "2026-10-19T00:00:00.000Z",
      },
    ]);
    listPlanProducts.mockResolvedValue([
      { variantId: "men", productId: "p", sku: "MEN", name: "Vetiver" },
    ]);
    renderPage("A");
    fireEvent.click(await screen.findByRole("button", { name: "Pick my own 12" }));
    expect(await screen.findByRole("heading", { name: "Choose your favourite 12" })).toBeInTheDocument();
    // The fragrance pool loads after the heading renders.
    expect(await screen.findByText("Vetiver")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choose your 12" })).toBeInTheDocument();
    await waitFor(() => expect(sessionStorage.getItem("sa-sub-agreement:A")).toBeNull());
  });

  it("shows an empty state when the market has no plans", async () => {
    confirmTestMarket();
    listSubscriptionPlans.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText(/No subscription plans are published/)).toBeInTheDocument();
  });

  it("shows the not-offered state and loads no plans when the market switched sign-ups off", async () => {
    confirmTestMarket();
    getSubscriptionSettings.mockResolvedValue(testSubscriptionSettings({ enabled: false, programName: null }));
    renderPage();
    expect(await screen.findByText("Subscription isn’t available in this market")).toBeInTheDocument();
    expect(listSubscriptionPlans).not.toHaveBeenCalled();
  });

  it("names the programme from the settings and keeps the queue at the market's limit", async () => {
    confirmTestMarket();
    getSubscriptionSettings.mockResolvedValue(testSubscriptionSettings({ programName: "نادي العطور", queueLimit: 6 }));
    listSubscriptionPlans.mockResolvedValue([
      {
        planCode: "A",
        name: "One",
        description: null,
        amount: "65.00",
        currencyCode: "AED",
        intervalUnit: "MONTH",
        intervalCount: 1,
        versionNumber: 1,
        publishedAt: "2026-10-19T00:00:00.000Z",
      },
    ]);
    renderPage();
    expect(await screen.findByText("نادي العطور · Monthly subscription")).toBeInTheDocument();
    expect(screen.getByText("Build a queue of up to 6 fragrances, one for each month. Or leave it to our perfumers to surprise you.")).toBeInTheDocument();
  });

  it("waits for the address's market before asking for settings or plans", async () => {
    renderPage();
    expect(await screen.findByRole("status")).toBeInTheDocument();
    expect(getSubscriptionSettings).not.toHaveBeenCalled();
    expect(listSubscriptionPlans).not.toHaveBeenCalled();
  });
});
