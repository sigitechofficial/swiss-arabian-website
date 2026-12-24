import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ shopperGet: vi.fn(), shopperPost: vi.fn() }));
const cart = vi.hoisted(() => ({
  addCartItems: vi.fn(),
  query: vi.fn(),
  lines: [] as Array<{ variantId: string; quantity: number }>,
}));
const ui = vi.hoisted(() => ({ setCartOpen: vi.fn(), zone: "SAPIL_UAE" }));

vi.mock("next/navigation", () => ({ usePathname: () => "/offers/TRIO" }));
vi.mock("@/lib/api/apiClient", () => api);
vi.mock("@/features/cart/api/cart.service", () => ({
  addCartItems: cart.addCartItems,
  storefrontCartQuery: (opts: { cartId?: string | null } = {}) => {
    cart.query(opts);
    const params = new URLSearchParams("zoneCode=SAPIL_UAE");
    if (opts.cartId) params.set("cartId", opts.cartId);
    return params;
  },
}));
vi.mock("@/features/markets/hooks/useMarketCurrency", () => ({ useMarketCurrency: () => "AED" }));
vi.mock("../utils/promotionAnalytics", () => ({ trackPromotion: vi.fn() }));
vi.mock("../utils/emptyBagMemory", () => ({ rememberEmptyOrigin: vi.fn() }));
vi.mock("@/stores/useUiStore", () => ({
  useUiStore: (pick: (s: unknown) => unknown) =>
    pick({ setCartOpen: ui.setCartOpen, catalogContext: ui.zone ? { zoneCode: ui.zone } : null }),
}));
vi.mock("@/stores/useCartStore", () => ({
  useCartStore: (pick: (s: unknown) => unknown) => pick({ setCartFromApi: vi.fn(), cartId: "c1", lines: cart.lines }),
}));

import { focusManager } from "@tanstack/react-query";
import { offerSavingRows, trimToRoom, useOfferShop } from "./useOfferShop";

const product = (sku: string, inStock = true) => ({
  productId: sku,
  variantId: null,
  sku,
  slug: sku.toLowerCase(),
  title: sku,
  image: null,
  price: "AED 50",
  amount: "50",
  inStock,
});
const payload = {
  available: true,
  offer: { campaignId: "c", campaignCode: "TRIO", mechanic: "SET_BUNDLE", marketCode: "SAPIL_UAE", badge: "Save 20%" },
  groups: [
    { id: "g1", name: "Her", requiredQuantity: 1, selectionMode: "replace", products: [product("A"), product("B", false)] },
    { id: "g2", name: "Him", requiredQuantity: 1, selectionMode: "replace", products: [product("C")] },
  ],
  copy: { add: "Add", choose: "Choose", remove: "Remove", replace: "Replace", tray: "Tray", before: "", saving: "", total: "", search: "" },
};

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  sessionStorage.clear();
  ui.zone = "SAPIL_UAE";
  api.shopperGet.mockReset();
  api.shopperPost.mockReset();
  // Any pick asks for a price after 350 ms: a test that does not mind the answer still needs one.
  api.shopperPost.mockResolvedValue({ available: false });
  cart.addCartItems.mockReset();
  cart.query.mockReset();
  cart.lines = [];
  ui.setCartOpen.mockReset();
});

describe("useOfferShop", () => {
  it("waits for the market, then loads the offer", async () => {
    ui.zone = "";
    const { result } = renderHook(() => useOfferShop("TRIO"), { wrapper });
    expect(result.current.status).toBe("loading");
    expect(api.shopperGet).not.toHaveBeenCalled();
  });

  it("is 'missing' when the offer does not run in the market", async () => {
    api.shopperGet.mockResolvedValue({ available: false });
    const { result } = renderHook(() => useOfferShop("TRIO"), { wrapper });
    await waitFor(() => expect(result.current.status).toBe("missing"));
  });

  it("builds the bundle, previews the price and adds every pick to the bag", async () => {
    api.shopperGet.mockResolvedValue(payload);
    api.shopperPost.mockResolvedValue({
      yourTotal: "AED 80",
      beforeSavings: "AED 100",
      subtotalAmount: "100",
      savingsAmount: "20",
      totalAmount: "80",
      message: "Ready",
      readyToAdd: true,
      unavailable: [],
    });
    cart.addCartItems.mockResolvedValue({ id: "c1" });
    const { result } = renderHook(() => useOfferShop("TRIO"), { wrapper });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    const [g1, g2] = result.current.shop!.groups;

    // Out of stock is never picked.
    act(() => result.current.choose(g1, g1.products[1]));
    expect(result.current.selections).toEqual([]);

    act(() => result.current.choose(g1, g1.products[0]));
    expect(result.current.activeId).toBe("g2");
    act(() => result.current.choose(g2, g2.products[0]));
    expect(result.current.unfilled).toEqual([]);

    await waitFor(() => expect(result.current.total).toBe(80));
    expect(result.current.subtotal).toBe(100);
    expect(result.current.savings).toBe(20);
    expect(result.current.ready).toBe(true);
    // Picks are kept for the session (per offer and market).
    expect(JSON.parse(sessionStorage.getItem("swiss-offer:SAPIL_UAE:TRIO") || "[]")).toHaveLength(2);

    await act(async () => {
      await result.current.addSelected();
    });
    expect(cart.addCartItems).toHaveBeenCalledWith(
      [
        { sku: "A", quantity: 1 },
        { sku: "C", quantity: 1 },
      ],
      "c1",
    );
    expect(ui.setCartOpen).toHaveBeenCalledWith(true);
    expect(result.current.addFailed).toBe(false);
  });

  // QA-116: a quote stands only for the picks it was asked for. Two quick picks give one quote
  // with both; until it is back, the last figures stay (pending) and nothing is "ready".
  it("quotes two quick picks once, and never shows a quote for older picks as current", async () => {
    api.shopperGet.mockResolvedValue(payload);
    let answer!: (value: unknown) => void;
    api.shopperPost.mockImplementation(
      () => new Promise((resolve) => {
        answer = resolve;
      }),
    );
    const { result } = renderHook(() => useOfferShop("TRIO"), { wrapper });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    const [g1, g2] = result.current.shop!.groups;

    act(() => result.current.choose(g1, g1.products[0]));
    act(() => result.current.choose(g2, g2.products[0]));
    expect(result.current.unfilled).toEqual([]);
    expect(result.current.pending).toBe(true);
    expect(result.current.ready).toBe(false);

    await waitFor(() => expect(api.shopperPost).toHaveBeenCalledTimes(1));
    expect(api.shopperPost.mock.calls[0]?.[1]).toMatchObject({
      selections: [
        { groupId: "g1", sku: "A", quantity: 1 },
        { groupId: "g2", sku: "C", quantity: 1 },
      ],
    });
    await act(async () => {
      answer({ yourTotal: "AED 80", beforeSavings: "AED 100", subtotalAmount: "100", savingsAmount: "20", totalAmount: "80", message: "Ready", readyToAdd: true, unavailable: [] });
    });
    expect(result.current.pending).toBe(false);
    expect(result.current.total).toBe(80);
    expect(result.current.ready).toBe(true);

    // Removing a pick makes the quote stale at once: last figures stay, but not "ready".
    act(() => result.current.removeSelection("g2", "C"));
    expect(result.current.pending).toBe(true);
    expect(result.current.ready).toBe(false);
    expect(result.current.total).toBe(80);
    expect(result.current.selections).toEqual([{ groupId: "g1", sku: "A", quantity: 1 }]);
  });

  // QA-117 (owner: "Yes, allow repeats"): the engine counts every unit, so the page lets the same
  // product fill a group of several places; a full group takes no more; remove takes one off.
  it("lets the same product fill an 'any 3' group, one place at a time", async () => {
    api.shopperGet.mockResolvedValue({
      ...payload,
      groups: [{ id: "minis", name: "Minis", requiredQuantity: 3, selectionMode: "many", products: [product("M1"), product("M2")] }],
    });
    api.shopperPost.mockResolvedValue({ yourTotal: "x", beforeSavings: "x", message: "", readyToAdd: true, unavailable: [] });
    const { result } = renderHook(() => useOfferShop("TRIO"), { wrapper });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    const [minis] = result.current.shop!.groups;

    act(() => result.current.choose(minis, minis.products[0]));
    act(() => result.current.choose(minis, minis.products[0]));
    expect(result.current.pickedCount("minis", "M1")).toBe(2);
    act(() => result.current.choose(minis, minis.products[1]));
    expect(result.current.unfilled).toEqual([]);
    // Full: a 4th pick changes nothing.
    act(() => result.current.choose(minis, minis.products[0]));
    expect(result.current.selections).toEqual([
      { groupId: "minis", sku: "M1", quantity: 2 },
      { groupId: "minis", sku: "M2", quantity: 1 },
    ]);
    // Remove takes ONE of M1 back out.
    act(() => result.current.removeSelection("minis", "M1"));
    expect(result.current.pickedCount("minis", "M1")).toBe(1);
    expect(result.current.unfilled.map((group) => group.id)).toEqual(["minis"]);
  });

  it("reports a failed add", async () => {
    api.shopperGet.mockResolvedValue(payload);
    api.shopperPost.mockResolvedValue({ yourTotal: "x", beforeSavings: "x", message: "", readyToAdd: true, unavailable: [] });
    cart.addCartItems.mockRejectedValue(new Error("no"));
    const { result } = renderHook(() => useOfferShop("TRIO"), { wrapper });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    const [g1, g2] = result.current.shop!.groups;
    act(() => result.current.choose(g1, g1.products[0]));
    act(() => result.current.choose(g2, g2.products[0]));
    await waitFor(() => expect(result.current.ready).toBe(true));
    await act(async () => {
      await result.current.addSelected();
    });
    expect(result.current.addFailed).toBe(true);
  });
});

describe("offerSavingRows", () => {
  const preview = {
    beforeSavings: "AED 901.00",
    yourTotal: "AED 630.70",
    message: "",
    readyToAdd: true,
    unavailable: [],
  };

  it("shows one row for the offer when no other offer applies", () => {
    expect(
      offerSavingRows({ ...preview, offerSaving: "AED 180.20", totalSavings: "AED 180.20", otherSavings: null }, 180.2),
    ).toEqual([{ kind: "offer", amount: 180.2, text: "AED 180.20" }]);
  });

  // QA-108: other offers (a spend ladder) stay out of the bundle box; the bag names them.
  it("shows only this offer's own saving when other offers also apply", () => {
    expect(
      offerSavingRows(
        { ...preview, offerSaving: "AED 1,180.20", otherSavings: "AED 90.10", totalSavings: "AED 1,270.30" },
        1270.3,
      ),
    ).toEqual([{ kind: "offer", amount: 1180.2, text: "AED 1,180.20" }]);
  });

  it("has no row while this offer saves nothing yet, even when another offer does", () => {
    expect(
      offerSavingRows({ ...preview, offerSaving: "AED 0.00", otherSavings: "AED 5.25", totalSavings: "AED 5.25" }, 5.25),
    ).toEqual([]);
  });

  it("has no rows without a saving", () => {
    expect(offerSavingRows(null, null)).toEqual([]);
    expect(offerSavingRows({ ...preview, offerSaving: "AED 0.00" }, 0)).toEqual([]);
  });
});

// O1: the offer page starts from the bag.
const minisWithBag = (filled: number, extra: Array<Record<string, unknown>> = []) => ({
  ...payload,
  groups: [
    {
      id: "minis",
      name: "Minis",
      requiredQuantity: 3,
      selectionMode: "many",
      products: [product("M1"), product("M2"), product("M3")],
      inBag: {
        filled,
        lines: [
          ...(filled
            ? [{ sku: "M1", productId: "M1", name: "Mini One", imageUrl: null, quantity: filled, inStock: true }]
            : []),
          ...extra,
        ],
      },
    },
  ],
});
const readyQuote = {
  yourTotal: "AED 150",
  beforeSavings: "AED 150",
  subtotalAmount: "150",
  savingsAmount: "0",
  totalAmount: "150",
  message: "Ready",
  readyToAdd: true,
  includesBag: true,
  unavailable: [],
};

describe("useOfferShop with the bag (O1)", () => {
  it("asks for the offer and the quote with the shopper's bag", async () => {
    api.shopperGet.mockResolvedValue(minisWithBag(1));
    api.shopperPost.mockResolvedValue(readyQuote);
    const { result } = renderHook(() => useOfferShop("TRIO"), { wrapper });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(api.shopperGet.mock.calls[0][0]).toContain("cartId=c1");
    act(() => result.current.choose(result.current.shop!.groups[0], product("M2")));
    await waitFor(() => expect(api.shopperPost).toHaveBeenCalled());
    expect(api.shopperPost.mock.calls[0][0]).toContain("cartId=c1");
  });

  it("a bag piece fills its place: the shopper picks only what is missing, and Add sends only the picks", async () => {
    api.shopperGet.mockResolvedValue(minisWithBag(1));
    api.shopperPost.mockResolvedValue(readyQuote);
    cart.addCartItems.mockResolvedValue({ id: "c1" });
    const { result } = renderHook(() => useOfferShop("TRIO"), { wrapper });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    const group = result.current.shop!.groups[0];
    expect(result.current.groupHave(group)).toBe(1);
    act(() => result.current.choose(group, product("M2")));
    act(() => result.current.choose(group, product("M3")));
    // The group is full (1 in the bag + 2 picks): a fourth piece is not taken.
    act(() => result.current.choose(group, product("M2")));
    expect(result.current.selections).toEqual([
      { groupId: "minis", sku: "M2", quantity: 1 },
      { groupId: "minis", sku: "M3", quantity: 1 },
    ]);
    await waitFor(() => expect(result.current.ready).toBe(true));
    await act(() => result.current.addSelected());
    expect(cart.addCartItems).toHaveBeenCalledWith(
      [
        { sku: "M2", quantity: 1 },
        { sku: "M3", quantity: 1 },
      ],
      "c1",
    );
    // They are in the bag now; the page reads them back as "In your bag".
    expect(result.current.selections).toEqual([]);
  });

  it("trims picks kept from earlier in the session to what the bag leaves open", async () => {
    sessionStorage.setItem("swiss-offer:SAPIL_UAE:TRIO", JSON.stringify([{ groupId: "minis", sku: "M2", quantity: 3 }]));
    api.shopperGet.mockResolvedValue(minisWithBag(2));
    const { result } = renderHook(() => useOfferShop("TRIO"), { wrapper });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    await waitFor(() => expect(result.current.selections).toEqual([{ groupId: "minis", sku: "M2", quantity: 1 }]));
  });

  it("re-reads the bag when the shopper comes back to the page (changed in another tab)", async () => {
    api.shopperGet.mockResolvedValueOnce(minisWithBag(0)).mockResolvedValue(minisWithBag(2));
    api.shopperPost.mockResolvedValue({ ...readyQuote, readyToAdd: false });
    const { result } = renderHook(() => useOfferShop("TRIO"), { wrapper });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    const group = result.current.shop!.groups[0];
    act(() => result.current.choose(group, product("M1")));
    act(() => result.current.choose(group, product("M2")));
    act(() => result.current.choose(group, product("M3")));
    expect(result.current.selections).toHaveLength(3);
    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    await waitFor(() => expect(api.shopperGet).toHaveBeenCalledTimes(2));
    // Two are in the bag now: one pick is left.
    await waitFor(() => expect(result.current.selections).toEqual([{ groupId: "minis", sku: "M1", quantity: 1 }]));
    focusManager.setFocused(undefined);
  });

  it("an out-of-stock bag piece is listed, not counted", async () => {
    api.shopperGet.mockResolvedValue(
      minisWithBag(1, [{ sku: "GONE", productId: "G", name: "Gone Mini", imageUrl: null, quantity: 1, inStock: false }]),
    );
    const { result } = renderHook(() => useOfferShop("TRIO"), { wrapper });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    const group = result.current.shop!.groups[0];
    expect(result.current.bagFilled(group)).toBe(1);
    expect(group.inBag?.lines.find((line) => line.sku === "GONE")?.inStock).toBe(false);
  });
});

describe("trimToRoom", () => {
  const group = (filled: number, requiredQuantity: number | null = 3) =>
    ({ id: "g", name: "G", requiredQuantity, selectionMode: "many", products: [], inBag: { filled, lines: [] } }) as never;
  it("keeps picks within what the group still needs, earliest first", () => {
    expect(
      trimToRoom([group(1)], [
        { groupId: "g", sku: "A", quantity: 1 },
        { groupId: "g", sku: "B", quantity: 2 },
      ]),
    ).toEqual([
      { groupId: "g", sku: "A", quantity: 1 },
      { groupId: "g", sku: "B", quantity: 1 },
    ]);
    expect(trimToRoom([group(3)], [{ groupId: "g", sku: "A", quantity: 1 }])).toEqual([]);
    expect(trimToRoom([group(5, null)], [{ groupId: "g", sku: "A", quantity: 4 }])).toEqual([
      { groupId: "g", sku: "A", quantity: 4 },
    ]);
  });
});
