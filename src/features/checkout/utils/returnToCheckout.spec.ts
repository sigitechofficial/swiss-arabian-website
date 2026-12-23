import { afterEach, describe, expect, it, vi } from "vitest";
import * as cartApi from "@/features/cart/api/cart.service";
import * as orders from "../api/orders.service";
import { clearDeclinedPayments, markDeclined, offeredPaymentMethods, returnToCheckout } from "./returnToCheckout";

const tabby = { providerCode: "tabby", methodCode: "tabby_installments" };
const tamara = { providerCode: "tamara", methodCode: "tamara_installments" };
const card = { providerCode: "stripe", methodCode: "stripe_card" };

describe("offeredPaymentMethods", () => {
  afterEach(() => clearDeclinedPayments());

  it("offers everything for a bag nobody declined", () => {
    expect(offeredPaymentMethods([tabby, tamara, card], "cart-1")).toEqual([tabby, tamara, card]);
  });

  it("drops only the provider that declined this bag", () => {
    markDeclined("tamara", "cart-1");
    expect(offeredPaymentMethods([tabby, tamara, card], "cart-1")).toEqual([tabby, card]);
    markDeclined("tabby", "cart-1");
    expect(offeredPaymentMethods([tabby, tamara, card], "cart-1")).toEqual([card]);
    // Another bag is not affected.
    expect(offeredPaymentMethods([tabby, tamara, card], "cart-2")).toEqual([tabby, tamara, card]);
  });

  it("offers both again once the order is placed", () => {
    markDeclined("tabby", "cart-1");
    markDeclined("tamara", "cart-1");
    clearDeclinedPayments();
    expect(offeredPaymentMethods([tabby, tamara, card], "cart-1")).toEqual([tabby, tamara, card]);
  });
});

describe("returnToCheckout after a declined card", () => {
  afterEach(() => {
    clearDeclinedPayments();
    vi.restoreAllMocks();
  });

  it("reopens the bag without touching any provider's offer", async () => {
    vi.spyOn(orders, "releaseOrderToCart").mockResolvedValue({ orderId: "o1", outcome: "released", cartId: "cart-1" });
    vi.spyOn(cartApi, "getActiveCart").mockResolvedValue({ cartId: "cart-1", items: [] } as never);
    markDeclined("tabby", "cart-1");
    await expect(returnToCheckout("o1", { provider: null })).resolves.toEqual({ kind: "checkout" });
    // Tabby declined this bag earlier: still not offered.
    expect(offeredPaymentMethods([tabby, card], "cart-1")).toEqual([card]);
  });

  it("answers paid, or kept while a payment is still open", async () => {
    const release = vi.spyOn(orders, "releaseOrderToCart");
    release.mockResolvedValueOnce({ orderId: "o1", outcome: "paid", cartId: null });
    await expect(returnToCheckout("o1", { provider: null })).resolves.toEqual({ kind: "paid" });
    release.mockResolvedValueOnce({ orderId: "o1", outcome: "not_released", cartId: null });
    await expect(returnToCheckout("o1", { provider: null })).resolves.toEqual({ kind: "kept" });
    // The shopper's own button cancels a running payment; opening checkout does not.
    expect(release).toHaveBeenLastCalledWith("o1", true);
    release.mockResolvedValueOnce({ orderId: "o1", outcome: "payment_open", cartId: null });
    await expect(returnToCheckout("o1", { leavePayment: false })).resolves.toEqual({ kind: "open" });
    expect(release).toHaveBeenLastCalledWith("o1", false);
  });
});
