import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  addCartItem: vi.fn(),
  getActiveCart: vi.fn(),
  removeCartItem: vi.fn(),
  updateCartItem: vi.fn(),
}));
const insiderAddToCart = vi.hoisted(() => vi.fn());
const reportBagRemoval = vi.hoisted(() => vi.fn());
vi.mock("./cart.service", () => api);
vi.mock("./applyServerCart", () => ({ applyServerCart: vi.fn() }));
vi.mock("../utils/adBagEvent", () => ({ reportBagAddition: vi.fn(), reportBagRemoval }));
vi.mock("@/lib/insider", () => ({ insiderAddToCart, insiderRemoveFromCart: vi.fn() }));
vi.mock("@/lib/api/toastApiError", () => ({ toastApiError: vi.fn() }));

import { useCartStore } from "@/stores/useCartStore";
import { addItemOptimistic, removeItemOptimistic, setQuantityOptimistic } from "./optimisticCart";

const answer = { cartId: "c1", items: [] };
const shown = () => useCartStore.getState().lines.find((l) => l.variantId === "v1")?.quantity ?? 0;
const settled = () => vi.waitFor(() => expect(useCartStore.getState().syncing).toBe(false));

beforeEach(() => {
  vi.clearAllMocks();
  for (const call of Object.values(api)) call.mockResolvedValue(answer);
  useCartStore.setState({
    cartId: "c1",
    lines: [
      { variantId: "v1", cartItemId: "i1", slug: "oud", title: "Oud", unitPrice: 100, currency: "AED", quantity: 1, remote: true },
    ],
  });
});

/** One call per tap was so slow that leaving the page lost the last taps (2026-12-24). */
describe("quick taps on - and +", () => {
  it("show every tap at once and send only the last number", async () => {
    for (const quantity of [2, 3, 4, 5]) setQuantityOptimistic("v1", quantity);
    expect(shown()).toBe(5);
    await settled();
    expect(api.updateCartItem.mock.calls.map(([input]) => input.quantity)).toEqual([5]);
    // The whole change is reported, not just the last tap.
    expect(insiderAddToCart).toHaveBeenCalledTimes(1);
  });

  it("send the newest number after the one already on its way", async () => {
    let release = (_: unknown) => {};
    api.updateCartItem.mockReturnValueOnce(new Promise((resolve) => (release = resolve)));
    setQuantityOptimistic("v1", 2);
    await vi.waitFor(() => expect(api.updateCartItem).toHaveBeenCalledTimes(1));
    setQuantityOptimistic("v1", 3);
    setQuantityOptimistic("v1", 4);
    release(answer);
    await settled();
    expect(api.updateCartItem.mock.calls.map(([input]) => input.quantity)).toEqual([2, 4]);
  });

  it("report units taken out once, and none when the bag refuses", async () => {
    setQuantityOptimistic("v1", 4);
    await settled();
    expect(reportBagRemoval).not.toHaveBeenCalled();
    setQuantityOptimistic("v1", 3);
    setQuantityOptimistic("v1", 0);
    await settled();
    expect(reportBagRemoval.mock.calls.map(([line, quantity]) => [line.variantId, quantity])).toEqual([["v1", 4]]);
  });

  it("go back to the number before the taps when the bag refuses", async () => {
    api.updateCartItem.mockRejectedValue(new Error("refused"));
    setQuantityOptimistic("v1", 2);
    setQuantityOptimistic("v1", 3);
    await settled();
    expect(shown()).toBe(1);
  });

  it("still remove the line before it is added again", async () => {
    removeItemOptimistic("v1");
    void addItemOptimistic({ variantId: "v1", quantity: 1, line: { slug: "oud", title: "Oud", unitPrice: 100, currency: "AED" } });
    setQuantityOptimistic("v1", 2);
    await settled();
    expect(api.removeCartItem).toHaveBeenCalledTimes(1);
    expect(api.removeCartItem.mock.invocationCallOrder[0]).toBeLessThan(api.addCartItem.mock.invocationCallOrder[0]);
  });
});
