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
const gifts = vi.hoisted(() => ({ views: [] as unknown[] }));
vi.mock("../hooks/useGiftAwards", () => ({ useGiftAwards: () => ({ awards: [], catalog: new Map(), views: gifts.views }) }));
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
  gifts.views = [];
});

describe("free delivery with no offer in progress (owner 2026-12-17: the look changed)", () => {
  it.each(["drawer", "cart", "checkout"] as const)("%s: keeps the Delivery line, never the old boxed bar", (surface) => {
    api.data = readApplicablePromotions({ offers: [], freeDelivery: inProgress, progress: null });
    const { container } = show(surface);
    expect(screen.getByText("Delivery")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
    expect(container.innerHTML).not.toContain("border-[var(--line)] bg-white");
  });

  it("draws nothing at all when there is nothing to say, so the bag's card hides", () => {
    api.data = readApplicablePromotions({ offers: [], freeDelivery: null, progress: null });
    expect(show("cart").container.innerHTML).toBe("");
  });
});

it("a second offer that waits for more pieces is one more way to save, and none is shown twice", () => {
  const pieces = (campaignCode: string, message: string) => ({ campaignCode, mechanic: "QUANTITY", message, destination: { kind: "page", path: `/offers/${campaignCode}` } });
  const free = pieces("BUY_2", "Add 2 more items to get 1 free.");
  const own = pieces("NOORA", "Add 2 more items from this offer to get 10% off.");
  const spend = { campaignCode: "TIER", mechanic: "TIERED_SPEND", message: "Spend more to unlock 10% off" };
  const rail = (primary: object, secondary: object[]) =>
    readApplicablePromotions({
      offers: [],
      freeDelivery: null,
      progress: { primary, primaryProgress: null, unlockedSummary: null, unlocked: [], secondary, marks: [] },
    });
  for (const [data, more] of [[rail(free, [own, spend]), "2 more ways to save"], [rail(spend, [free, own]), "1 more way to save"]] as const) {
    api.data = data;
    const { container } = show("cart");
    expect(screen.getByText(more)).toBeInTheDocument();
    for (const line of [free, own]) expect(container.textContent?.split(line.message)).toHaveLength(2);
    cleanup();
  }
});

describe("the free gift line (owner 2026-12-17: drawn like Delivery; the shopper can choose)", () => {
  const withGift = () =>
    readApplicablePromotions({
      offers: [],
      freeDelivery: null,
      progress: {
        primary: null,
        primaryProgress: null,
        unlockedSummary: null,
        unlocked: [{ campaignCode: "GWP", mechanic: "GWP", message: "Free gift unlocked" }],
        secondary: [],
        marks: [],
      },
    });
  const awarded = (change: (() => void) | null) => ({ kind: "awarded", key: "g", gifts: [{ title: "Mini Oud" }], change });

  it("names the gift under its kind, with nothing to press when the gift is added automatically", () => {
    api.data = withGift();
    gifts.views = [awarded(null)];
    show("cart");
    expect(screen.getByText("Gift")).toBeInTheDocument();
    expect(screen.getByText("Free gift unlocked: Mini Oud")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("opens the gift choices when the shopper has to choose", () => {
    const open = vi.fn();
    api.data = withGift();
    gifts.views = [{ kind: "choose", key: "g", open }];
    show("drawer");
    expect(screen.getByText("A free gift is waiting")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Choose your free gift" }));
    expect(open).toHaveBeenCalledTimes(1);
  });

  // UAE-G1179 (owner 2026-12-19): "Change gift" showed here and on the gift's row; the row keeps it.
  it.each(["drawer", "cart"] as const)("%s: a chosen gift is named here and changed from its own row only", (surface) => {
    api.data = withGift();
    gifts.views = [awarded(vi.fn())];
    show(surface);
    expect(screen.getByText("Free gift unlocked: Mini Oud")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change gift" })).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("keeps an unchosen gift on the bag when nothing else is in progress", () => {
    api.data = readApplicablePromotions({
      offers: [],
      freeDelivery: null,
      progress: { primary: null, primaryProgress: null, unlockedSummary: null, unlocked: [], secondary: [{ campaignCode: "GWP", mechanic: "GWP", message: "Choose your gift" }], marks: [] },
    });
    gifts.views = [{ kind: "choose", key: "g", open: vi.fn() }];
    show("cart");
    expect(screen.getByRole("button", { name: "Choose your free gift" })).toBeInTheDocument();
    expect(screen.queryByText(/more way/)).toBeNull();
  });

  // Owner 2026-12-19 (SA dev bag): one gift to choose showed three prompts — this line, the gift
  // offer's own goal ("Free gift · Choose your free gift.") and the box under the items.
  // Checkout too (owner 2026-12-20: checkout still drew the old box for a gift to choose).
  it.each(["drawer", "cart", "checkout"] as const)("%s: a gift to choose is asked for once, never again as its offer's goal", (surface) => {
    api.data = readApplicablePromotions({
      offers: [],
      freeDelivery: inProgress,
      progress: {
        primary: { campaignCode: "GWP_CHOICE", mechanic: "GWP", message: "Choose your free gift." },
        primaryProgress: null,
        unlockedSummary: null,
        unlocked: [],
        secondary: [],
        marks: [],
      },
    });
    gifts.views = [{ kind: "choose", key: "g", open: vi.fn() }];
    show(surface);
    expect(screen.getAllByText(/choose your free gift/i)).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Choose your free gift" })).toHaveLength(1);
    expect(screen.getAllByText("Gift")).toHaveLength(1);
    expect(screen.getByText("Delivery")).toBeInTheDocument();
  });

  it("asks for a gift to choose even when no offer is in progress", () => {
    api.data = readApplicablePromotions({ offers: [], freeDelivery: inProgress, progress: null });
    gifts.views = [{ kind: "choose", key: "g", open: vi.fn() }];
    show("drawer");
    expect(screen.getByRole("button", { name: "Choose your free gift" })).toBeInTheDocument();
    expect(screen.getByText("Delivery")).toBeInTheDocument();
  });

  it("keeps the gift offer's goal while the gift is still to be earned", () => {
    api.data = readApplicablePromotions({
      offers: [],
      freeDelivery: null,
      progress: {
        primary: { campaignCode: "GWP_250", mechanic: "GWP", message: "Add \u2066\u20c310.00\u2069 more to unlock Free Gift" },
        primaryProgress: 96,
        unlockedSummary: null,
        unlocked: [],
        secondary: [],
        marks: [],
      },
    });
    show("drawer");
    expect(screen.getByText(/more to unlock Free Gift/)).toBeInTheDocument();
  });

  it("only names the gift at checkout: choosing stays on the bag", () => {
    api.data = withGift();
    gifts.views = [awarded(vi.fn())];
    show("checkout");
    expect(screen.getByText("Free gift unlocked: Mini Oud")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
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

  it("a spend ladder has its own kind above its steps, never a bare sentence under delivery (owner 2026-12-17)", () => {
    const data = bag(inProgress) as { progress: { primary: Record<string, unknown>; marks: unknown[] } };
    data.progress.primary = { ...data.progress.primary, campaignCode: "LADDER", rewardType: "PERCENTAGE", message: "Spend \u2066\u20c3175.50\u2069 more to unlock 5% off" };
    data.progress.marks = [
      { label: "5% off", detail: "200", state: "current", rewardType: "PERCENTAGE", threshold: "200" },
      { label: "10% off", detail: "400", state: "next", rewardType: "PERCENTAGE", threshold: "400" },
    ];
    api.data = data;
    show("cart");
    expect(screen.getByText("Spend & save")).toBeInTheDocument();
    expect(screen.getByText("\u2066\u20c3175.50\u2069").tagName).toBe("STRONG");
    expect(screen.getByLabelText(/^5% off/)).toHaveAttribute("aria-current", "step");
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

describe("a step's name (owner 2026-12-29: \"Free delivery + 10% off + free gi…\")", () => {
  const steps = (reward: boolean) =>
    readApplicablePromotions({
      offers: [],
      freeDelivery: null,
      progress: {
        primary: null,
        primaryProgress: null,
        unlockedSummary: null,
        unlocked: [],
        secondary: [],
        marks: ["Free delivery", "Free delivery + 10% off", "Free delivery + 10% off + free gift"].map((label, index) => ({
          label,
          detail: "AED",
          state: "complete",
          tierId: `t${index}`,
          threshold: ["200", "400", "500"][index],
          ...(reward ? { rewardType: "PERCENTAGE" } : {}),
        })),
      },
    });

  it.each([true, false])("is never cut, however long (reward steps: %s)", (reward) => {
    api.data = steps(reward);
    show("cart");
    const name = screen.getByText("Free delivery + 10% off + free gift");
    expect(name).not.toHaveClass("truncate");
    // Circle, name and spend are rows every step shares, so a longer name keeps the spends level.
    expect(name.closest("li")).toHaveClass("row-span-3", "grid-rows-subgrid");
  });
});
