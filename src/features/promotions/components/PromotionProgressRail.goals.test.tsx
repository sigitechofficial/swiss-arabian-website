import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useUiStore } from "@/stores/useUiStore";
import { readApplicablePromotions } from "../types/promotions";
import { readPromotionDiscovery } from "../types/discovery";
import { PromotionProgressRail } from "./PromotionProgressRail";

vi.mock("next/navigation", () => ({
  usePathname: () => "/~URD1/cart",
  useRouter: () => ({ push: vi.fn() }),
}));

const api = vi.hoisted(() => ({ data: null as unknown }));
vi.mock("../hooks/useApplicablePromotions", () => ({
  useApplicablePromotions: () => ({ data: api.data }),
}));
const discovery = vi.hoisted(() => ({ data: null as unknown }));
vi.mock("../hooks/usePromotionDiscovery", () => ({
  usePromotionDiscovery: () => ({ data: discovery.data }),
}));

/** The SA dev bag of 2026-12-13: AED 240, free Standard Delivery from 250, three spend goals. */
function bag(freeDelivery: Record<string, unknown>) {
  return readApplicablePromotions({
    offers: [],
    freeDelivery,
    progress: {
      primary: {
        campaignCode: "GWP_250",
        mechanic: "TIERED_SPEND",
        rewardType: "FREE_GIFT",
        destination: { kind: "page", path: "/offers/GWP_250" },
        message: "Add \u2066\u20c310.00\u2069 more to unlock Free Gift",
      },
      primaryProgress: 96,
      unlockedSummary: null,
      unlocked: [],
      secondary: [
        { campaignCode: "OD_300", mechanic: "TIERED_SPEND", rewardType: "PERCENTAGE", destination: { kind: "page", path: "/offers/OD_300" }, message: "Spend \u2066\u20c360.00\u2069 more on eligible items to unlock 10% off" },
        { campaignCode: "TIER", mechanic: "TIERED_SPEND", destination: { kind: "page", path: "/offers/TIER" }, message: "\u2066\u20c3160.00\u2069 away from 10% off." },
        { campaignCode: "", mechanic: "CONFLICT", message: "Another offer was applied instead." },
      ],
      marks: [],
    },
  });
}

const inProgress = {
  state: "IN_PROGRESS",
  source: "METHOD_THRESHOLD",
  currencyCode: "AED",
  threshold: "250.00",
  remaining: "22.00",
  spent: "228.00",
  progressPercent: 91,
  method: { code: "standard_delivery", name: "Standard Delivery" },
};

function show(surface: "drawer" | "cart" | "checkout") {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <PromotionProgressRail surface={surface} inset={false} />
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  api.data = null;
  discovery.data = null;
});

describe("bag goals (owner 2026-12-13: free delivery line missing, offer line lifeless)", () => {
  it.each(["drawer", "cart", "checkout"] as const)("%s: free delivery shows above the offer goal, never hidden by it", (surface) => {
    api.data = bag(inProgress);
    const { container } = show(surface);
    const bars = container.querySelectorAll("[role=progressbar]");
    expect(bars).toHaveLength(2);
    expect(screen.getByText(/free Standard Delivery/i)).toBeInTheDocument();
    // Free delivery first, then the offer.
    const goal = container.querySelector("[data-goal=GWP_250]")!;
    expect(bars[0].compareDocumentPosition(goal) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("the offer goal is a link to its offer, with the amount in bold and its own bar; opening it closes the bag", () => {
    api.data = bag(inProgress);
    useUiStore.getState().setCartOpen(true);
    const { container } = show("drawer");
    const goal = container.querySelector<HTMLAnchorElement>("a[data-goal=GWP_250]")!;
    expect(goal.getAttribute("href")).toBe("/~URD1/offers/GWP_250");
    expect(within(goal).getByText("\u2066\u20c310.00\u2069").tagName).toBe("STRONG");
    expect(within(goal).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "96");
    fireEvent.click(goal);
    expect(useUiStore.getState().cartOpen).toBe(false);
  });

  it("the other goals sit behind 'N more ways to save', each a link; conflicts are not goals", () => {
    api.data = bag(inProgress);
    const { container } = show("cart");
    expect(screen.getByText("2 more ways to save")).toBeInTheDocument();
    expect(container.querySelector("a[data-goal=OD_300]")).not.toBeNull();
    expect(container.querySelector("a[data-goal=TIER]")).not.toBeNull();
    expect(screen.queryByText("Another offer was applied instead.")).not.toBeInTheDocument();
  });

  it("O4: a goal links only where its offer leads; an offer without its own page is not a link", () => {
    const data = bag(inProgress) as { progress: { primary: Record<string, unknown> } };
    data.progress.primary = { ...data.progress.primary, destination: { kind: "none", path: null } };
    api.data = data;
    const { container } = show("drawer");
    expect(container.querySelector("a[data-goal=GWP_250]")).toBeNull();
    expect(screen.getByText(/to unlock Free Gift/)).toBeInTheDocument();
  });

  it("O4: the link is the server's path for the offer, under the market", () => {
    const data = bag(inProgress) as { progress: { primary: Record<string, unknown> } };
    data.progress.primary = { ...data.progress.primary, destination: { kind: "page", path: "/offers/GIFT%20SET" } };
    api.data = data;
    const { container } = show("drawer");
    expect(container.querySelector("a[data-goal=GWP_250]")?.getAttribute("href")).toBe("/~URD1/offers/GIFT%20SET");
  });

  it("O5: an offer without its own page leads to its product list, under the market", () => {
    const data = bag(inProgress) as { progress: { primary: Record<string, unknown> } };
    data.progress.primary = { ...data.progress.primary, destination: { kind: "list", path: "/products?offer=HOME%2050" } };
    api.data = data;
    const { container } = show("drawer");
    expect(container.querySelector("a[data-goal=GWP_250]")?.getAttribute("href")).toBe("/~URD1/products?offer=HOME%2050");
  });

  it("no free-delivery goal in the market: only the offer goals", () => {
    api.data = bag({ state: "NONE" });
    const { container } = show("drawer");
    expect(container.querySelectorAll("[role=progressbar]")).toHaveLength(1);
    expect(container.querySelector("a[data-goal=GWP_250]")).not.toBeNull();
  });

  it("each goal reads like the offers sheet: its kind and the offer's name, then the next step (owner 2026-12-13)", () => {
    api.data = bag(inProgress);
    discovery.data = readPromotionDiscovery({
      offers: [
        { campaignId: "g", campaignCode: "GWP_250", mechanic: "GWP", publicTitle: "Spend 250, free gift" },
        { campaignId: "o", campaignCode: "OD_300", mechanic: "PERCENT", publicTitle: "Spend 300, 10% off" },
      ],
    });
    const { container } = show("drawer");
    const goal = container.querySelector<HTMLElement>("a[data-goal=GWP_250]")!;
    expect(within(goal).getByText("Spend 250, free gift")).toBeInTheDocument();
    expect(within(goal).getByText("Gift")).toBeInTheDocument();
    expect(goal.textContent).toContain("more to unlock Free Gift");
    // Free delivery in the same frame, with its kind.
    expect(screen.getByText("Delivery")).toBeInTheDocument();
    // A goal whose offer is not in the list still shows its sentence.
    expect(container.querySelector("a[data-goal=TIER]")?.textContent).toContain("away from 10% off");
  });
});
