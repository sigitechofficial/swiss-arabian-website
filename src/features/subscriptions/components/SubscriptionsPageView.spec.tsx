import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/stores/useAuthStore";
import { confirmTestMarket, resetTestMarket, testSubscriptionSettings } from "../testing/subscriptionMarket";
import { SubscriptionsPageView } from "./SubscriptionsPageView";
import { aed } from "@/test/money";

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
        surpriseAudiences: ["MEN", "WOMEN"],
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
        surpriseAudiences: ["MEN", "WOMEN"],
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
        surpriseAudiences: ["MEN", "WOMEN"],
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
        surpriseAudiences: ["MEN", "WOMEN"],
      },
    ]);
    renderPage();
    // U73: each plan card states its monthly total once ("AED 65.00 / month").
    expect(await screen.findByText(`${aed("65.00")} / month`)).toBeInTheDocument();
    expect(screen.getByText(`${aed("220.00")} / month`)).toBeInTheDocument();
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
        surpriseAudiences: ["MEN", "WOMEN"],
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

  it("offers Surprise only for an audience with a published year (sign-up refuses the others)", async () => {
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
        // Only a Men year is published.
        surpriseAudiences: ["MEN"],
      },
    ]);
    listPlanProducts.mockResolvedValue([{ variantId: "uni", productId: "p", sku: "UNI", name: "Amber" }]);
    renderPage();
    // Wait for the plan itself (the mode buttons render before the plans load).
    await screen.findAllByText("One");
    const surprise = screen.getByRole("button", { name: "Surprise me" });
    expect(surprise).toBeEnabled();
    expect(surprise).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("button", { name: "Women" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Surprise me" })).toBeDisabled());
    expect(screen.getByRole("button", { name: "Surprise me" })).toHaveAccessibleDescription(
      "Not offered for this choice on this plan yet. Pick your own instead.",
    );
    // The page moves to picking: the shopper never reaches a sign-up the server refuses.
    expect(screen.getByRole("button", { name: "Pick my own 12" })).toHaveAttribute("aria-pressed", "true");
    expect(await screen.findByText("Amber")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Men" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Surprise me" })).toBeEnabled());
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
        surpriseAudiences: ["MEN", "WOMEN"],
      },
    ]);
    listPlanProducts.mockResolvedValue([]);
    renderPage();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Women" })).toHaveAttribute("aria-pressed", "true"),
    );
  });

  const onePlan = {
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
    surpriseAudiences: ["MEN", "WOMEN"],
  };

  it("opens checkout on the first tap from the plans page, not the plan's own page", async () => {
    useAuthStore.setState({ isAuthenticated: true, bootstrapped: true, user: { id: "c", email: "a@b.c" } });
    confirmTestMarket();
    listSubscriptionPlans.mockResolvedValue([onePlan]);
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Subscribe now" }));
    expect(routerPush).toHaveBeenCalledTimes(1);
    expect(routerPush).toHaveBeenCalledWith("/subscriptions/A/checkout");
  });

  it("asks a signed-out shopper on the plans page to sign in, then go to checkout", async () => {
    useAuthStore.getState().setBootstrapped(true);
    confirmTestMarket();
    listSubscriptionPlans.mockResolvedValue([onePlan]);
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Subscribe now" }));
    expect(routerPush).toHaveBeenCalledTimes(1);
    expect(routerPush).toHaveBeenCalledWith("/login?returnTo=%2Fsubscriptions%2FA%2Fcheckout");
  });

  describe("signed out on the plan's own page", () => {
    const signIn = async () => {
      const button = await screen.findByRole("button", { name: "Sign in to subscribe" });
      await waitFor(() => expect(button).toBeEnabled());
      fireEvent.click(button);
      expect(routerPush).toHaveBeenCalledTimes(1);
      return new URLSearchParams(String(routerPush.mock.calls[0][0]).split("?")[1]).get("returnTo");
    };
    beforeEach(() => {
      useAuthStore.getState().setBootstrapped(true);
      confirmTestMarket();
      listSubscriptionPlans.mockResolvedValue([onePlan]);
      listPlanProducts.mockResolvedValue([{ variantId: "v1", sku: "S1", name: "Oud One", audience: "MEN" }]);
    });

    it("returns from sign-in to the plan's list when nothing is picked (BUG-005)", async () => {
      sessionStorage.setItem("sa-sub-draft:A", JSON.stringify({ mode: "QUEUE", selected: [], audience: "MEN" }));
      renderPage("A");
      expect(await signIn()).toBe("/subscriptions/A#favourite-12");
    });

    it("returns from sign-in to checkout with a pick", async () => {
      sessionStorage.setItem("sa-sub-draft:A", JSON.stringify({ mode: "QUEUE", selected: ["v1"], audience: "MEN" }));
      renderPage("A");
      expect(await signIn()).toBe("/subscriptions/A/checkout");
    });

    it("returns from sign-in to checkout for Surprise me", async () => {
      renderPage("A");
      expect(await signIn()).toBe("/subscriptions/A/checkout");
    });

    it.each([
      ["#favourite-12", 1],
      ["", 0],
    ])("opened at %j, it scrolls to the list %i time(s)", async (hash, times) => {
      const scroll = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});
      window.history.replaceState(null, "", `/subscriptions/A${hash}`);
      sessionStorage.setItem("sa-sub-draft:A", JSON.stringify({ mode: "QUEUE", selected: [], audience: "MEN" }));
      try {
        renderPage("A");
        await screen.findByText("Oud One");
        expect(scroll).toHaveBeenCalledTimes(times);
      } finally {
        scroll.mockRestore();
        window.history.replaceState(null, "", "/");
      }
    });
  });

  it("finds the picks again on the plans page after Back from checkout", async () => {
    useAuthStore.setState({ isAuthenticated: true, bootstrapped: true, user: { id: "c", email: "a@b.c" } });
    confirmTestMarket();
    listSubscriptionPlans.mockResolvedValue([onePlan]);
    listPlanProducts.mockResolvedValue([
      { variantId: "v1", sku: "S1", name: "Oud One", audience: "MEN" },
      { variantId: "v2", sku: "S2", name: "Oud Two", audience: "MEN" },
    ]);
    sessionStorage.setItem("sa-sub-draft:A", JSON.stringify({ mode: "QUEUE", selected: ["v1", "v2"], audience: "MEN" }));
    renderPage();
    const subscribe = await screen.findByRole("button", { name: "Subscribe now" });
    await waitFor(() => expect(subscribe).toBeEnabled());
    fireEvent.click(subscribe);
    expect(JSON.parse(sessionStorage.getItem("sa-sub-draft:A")!).selected).toEqual(["v1", "v2"]);
    expect(routerPush).toHaveBeenCalledWith("/subscriptions/A/checkout");
  });

  it("with two plans, continues to checkout for the plan on screen", async () => {
    useAuthStore.setState({ isAuthenticated: true, bootstrapped: true, user: { id: "c", email: "a@b.c" } });
    confirmTestMarket();
    listSubscriptionPlans.mockResolvedValue([onePlan, { ...onePlan, planCode: "B", name: "Two" }]);
    const first = renderPage();
    const subscribe = await screen.findByRole("button", { name: "Subscribe now" });
    await waitFor(() => expect(subscribe).toBeEnabled());
    fireEvent.click(subscribe);
    expect(routerPush).toHaveBeenLastCalledWith("/subscriptions/A/checkout");
    // The first plan is already the one on screen: its card opens nothing.
    routerPush.mockClear();
    expect(screen.getByRole("button", { name: /^One/ })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: /^One/ }));
    expect(routerPush).not.toHaveBeenCalled();
    // The other plan's card opens that plan in place, and its own button goes to its checkout.
    fireEvent.click(screen.getByRole("button", { name: /^Two/ }));
    expect(routerPush).toHaveBeenLastCalledWith("/subscriptions/B", { scroll: false });
    first.unmount();
    renderPage("B");
    // The new page puts the keyboard focus back on the card just used.
    await waitFor(() => expect(screen.getByRole("button", { name: /^Two/ })).toHaveFocus());
    const subscribeB = await screen.findByRole("button", { name: "Subscribe now" });
    await waitFor(() => expect(subscribeB).toBeEnabled());
    fireEvent.click(subscribeB);
    expect(routerPush).toHaveBeenLastCalledWith("/subscriptions/B/checkout");
  });

  it("filters the fragrances by family from one menu", async () => {
    confirmTestMarket();
    listSubscriptionPlans.mockResolvedValue([onePlan]);
    listPlanProducts.mockResolvedValue([
      { variantId: "v", productId: "p", sku: "SKU-V", name: "Vetiver", families: [{ code: "woody", name: "Woody" }] },
      { variantId: "a", productId: "p", sku: "A", name: "Rose", families: [{ code: "floral", name: "Floral" }] },
    ]);
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Pick my own 12" }));
    expect(await screen.findByText("Vetiver")).toBeInTheDocument();
    // Each card names its scent, as the shop's product cards do, and never the product code.
    expect(screen.getByText("Woody")).toBeInTheDocument();
    expect(screen.queryByText("SKU-V")).not.toBeInTheDocument();
    const menu = screen.getByRole("combobox", { name: /Fragrance family/ });
    expect(menu).toHaveTextContent("All families");
    fireEvent.click(menu);
    fireEvent.click(await screen.findByRole("option", { name: "Floral (1)" }));
    await waitFor(() => expect(screen.queryByText("Vetiver")).not.toBeInTheDocument());
    expect(screen.getByText("Rose")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(await screen.findByText("Vetiver")).toBeInTheDocument();
    // With nothing picked the queue's button says what to do, never "Continue with 0 picks".
    expect(screen.queryByRole("button", { name: /Continue with/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Add to queue" })[0]!);
    expect(screen.getAllByRole("button", { name: "Continue with 1 pick" })[0]).toBeInTheDocument();
  });

  it("switches plans on a plan's own page, without jumping to the top", async () => {
    confirmTestMarket();
    listSubscriptionPlans.mockResolvedValue([onePlan, { ...onePlan, planCode: "B", name: "Two" }]);
    renderPage("B");
    const two = await screen.findByRole("button", { name: /^Two/ });
    expect(two).toHaveAttribute("aria-pressed", "true");
    // Opened from a link, not by picking a card: the focus is not moved.
    expect(two).not.toHaveFocus();
    fireEvent.click(two);
    expect(routerPush).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /^One/ }));
    expect(routerPush).toHaveBeenCalledExactlyOnceWith("/subscriptions/A", { scroll: false });
  });

  it("offers the other plans when the address names a plan that is not available", async () => {
    confirmTestMarket();
    listSubscriptionPlans.mockResolvedValue([onePlan, { ...onePlan, planCode: "B", name: "Two" }]);
    renderPage("GONE");
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    const one = screen.getByRole("button", { name: /^One/ });
    expect(one).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(one);
    expect(routerPush).toHaveBeenCalledExactlyOnceWith("/subscriptions/A", { scroll: false });
  });

  it("continues an unpaid sign-up from the plans page instead of offering picks it would not use", async () => {
    useAuthStore.setState({ isAuthenticated: true, bootstrapped: true, user: { id: "c", email: "a@b.c" } });
    confirmTestMarket();
    sessionStorage.setItem("sa-sub-agreement:A", "unpaid");
    sessionStorage.setItem("sa-sub-draft:A", JSON.stringify({ mode: "QUEUE", selected: ["v1"], audience: "MEN" }));
    getMySubscription.mockResolvedValue({ id: "unpaid", status: "PENDING_ACTIVATION", planCode: "A" });
    listSubscriptionPlans.mockResolvedValue([onePlan]);
    listPlanProducts.mockResolvedValue([{ variantId: "v1", productId: "p", sku: "S1", name: "Oud One" }]);
    renderPage();
    const button = await screen.findByRole("button", { name: "Continue to checkout" });
    expect(screen.queryByRole("heading", { name: "Choose your favourite 12" })).not.toBeInTheDocument();
    fireEvent.click(button);
    expect(routerPush).toHaveBeenCalledWith("/subscriptions/A/checkout?agreement=unpaid");
  });

  it("waits for the sign-in before it continues, so a signed-in shopper never gets the login form", async () => {
    confirmTestMarket();
    listSubscriptionPlans.mockResolvedValue([onePlan]);
    renderPage();
    const button = await screen.findByRole("button", { name: "Subscribe now" });
    expect(button).toBeDisabled();
    act(() => useAuthStore.setState({ isAuthenticated: true, bootstrapped: true, user: { id: "c", email: "a@b.c" } }));
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    expect(routerPush).toHaveBeenCalledWith("/subscriptions/A/checkout");
  });

  it("does not continue with the other audience's picks while the new list loads", async () => {
    useAuthStore.setState({ isAuthenticated: true, bootstrapped: true, user: { id: "c", email: "a@b.c" } });
    confirmTestMarket();
    listSubscriptionPlans.mockResolvedValue([onePlan]);
    listPlanProducts.mockImplementation((_plan: string, _zone: string, audience: string) =>
      audience === "WOMEN"
        ? new Promise(() => {})
        : Promise.resolve([{ variantId: "men", productId: "p", sku: "MEN", name: "Vetiver" }]),
    );
    sessionStorage.setItem("sa-sub-draft:A", JSON.stringify({ mode: "QUEUE", selected: ["men"], audience: "MEN" }));
    renderPage();
    const button = await screen.findByRole("button", { name: "Subscribe now" });
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Women" }));
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(routerPush).not.toHaveBeenCalled();
  });

  it("opens one plan on the new design, with the other plans still offered", async () => {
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
        surpriseAudiences: ["MEN", "WOMEN"],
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
        surpriseAudiences: ["MEN", "WOMEN"],
      },
    ]);
    renderPage("A");
    expect(await screen.findByText("Which plan?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^One/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /^Two/ })).toHaveAttribute("aria-pressed", "false");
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
        surpriseAudiences: ["MEN", "WOMEN"],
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
        surpriseAudiences: ["MEN", "WOMEN"],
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
    expect(screen.getAllByRole("button", { name: "Choose your 12" })[0]).toBeEnabled();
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
        surpriseAudiences: ["MEN", "WOMEN"],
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
