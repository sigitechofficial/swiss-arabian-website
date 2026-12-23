import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCartStore } from "@/stores/useCartStore";
import { KeyedError } from "@/lib/i18n/keyedError";
import { addItemOptimisticOutcome, removeItemOptimistic, setQuantityOptimistic } from "../api/optimisticCart";
import * as cart from "../api/cart.service";
import { bagLocked, lockBag, unlockBag } from "./bagLock";

/**
 * Azure dev 2026-12-22, order URD1-MXZ352V4-F201FA: items added right after Pay cancelled the payment.
 */
const send = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/apiClient", () => ({
  shopperGet: send,
  shopperPost: send,
  shopperPatch: send,
  shopperPut: send,
  shopperDelete: send,
}));
const toastApiError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/toastApiError", () => ({ toastApiError }));

const line = { variantId: "v-1", cartItemId: "i-1", slug: "oud", title: "Oud", unitPrice: 100, currency: "AED", quantity: 1 };

beforeEach(() => {
  send.mockReset();
  toastApiError.mockReset();
  useCartStore.setState({ cartId: "c-1", lines: [line], totals: null, syncing: false });
});
afterEach(() => {
  (["placing", "card", "wallet"] as const).forEach(unlockBag);
  vi.useRealTimers();
});

describe("the bag while a payment runs", () => {
  it("an add, a quantity and a removal change nothing, send nothing and say why", async () => {
    lockBag("card");
    const outcome = await addItemOptimisticOutcome({
      sku: "SKU-2",
      quantity: 1,
      line: { slug: "musk", title: "Musk", unitPrice: 50, currency: "AED" },
    });
    setQuantityOptimistic("v-1", 3);
    removeItemOptimistic("v-1");

    expect(outcome).toBe("FAILED");
    expect(useCartStore.getState().lines).toEqual([line]);
    expect(send).not.toHaveBeenCalled();
    expect(toastApiError).toHaveBeenCalledTimes(3);
    expect((toastApiError.mock.calls[0]?.[0] as KeyedError).messageKey).toBe("error.bagPaying");
  });

  it.each([
    ["add several", () => cart.addCartItems([{ sku: "S", quantity: 1 }], "c")],
    ["add", () => cart.addCartItem({ sku: "S", quantity: 1, cartId: "c" })],
    ["quantity", () => cart.updateCartItem({ cartItemId: "i", cartId: "c", quantity: 2 })],
    ["remove", () => cart.removeCartItem({ cartItemId: "i", cartId: "c" })],
    ["clear", () => cart.clearCartItems("c")],
    ["coupon", () => cart.applyCartCoupon("c", "X")],
    ["coupon off", () => cart.removeCartCoupon("c", "X")],
    ["gift", () => cart.selectCartGift("c", "S")],
    ["gift card", () => cart.applyCartGiftCard("c", "X")],
    ["gift cards off", () => cart.removeCartGiftCards("c")],
    ["points", () => cart.applyCartLoyaltyRedemption("c", 10)],
    ["points off", () => cart.removeCartLoyaltyRedemption("c")],
  ])("%s is never sent", async (_, write) => {
    lockBag("card");
    await expect(write()).rejects.toBeInstanceOf(KeyedError);
    expect(send).not.toHaveBeenCalled();
  });

  it("reading the bag still works, and changes work again once the payment ends", async () => {
    send.mockResolvedValue({ cartId: "c", items: [] });
    lockBag("card");
    await cart.getActiveCart("c");
    unlockBag("card");
    await cart.addCartItem({ sku: "S", quantity: 1, cartId: "c" });
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("stays locked until every step that holds it has ended", () => {
    lockBag("placing");
    lockBag("card");
    unlockBag("placing");
    expect(bagLocked()).toBe(true);
    unlockBag("card");
    expect(bagLocked()).toBe(false);
  });

  it("a card form that never answers cannot keep it locked; locking again starts the limit anew", () => {
    vi.useFakeTimers();
    lockBag("card", { limitMs: 1000 });
    vi.advanceTimersByTime(900);
    lockBag("card", { limitMs: 1000 });
    vi.advanceTimersByTime(900);
    expect(bagLocked()).toBe(true);
    vi.advanceTimersByTime(100);
    expect(bagLocked()).toBe(false);
  });
});
