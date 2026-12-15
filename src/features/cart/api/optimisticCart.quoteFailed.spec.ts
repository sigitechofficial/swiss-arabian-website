import { beforeEach, describe, expect, it } from "vitest";
import { markQuoteFailedIfUnpriced, runQueuedCart } from "./optimisticCart";
import { useCartStore } from "@/stores/useCartStore";

const line = { variantId: "v1", slug: "rose", title: "Rose", unitPrice: 120, currency: "AED", quantity: 1 };

/** A bag that cannot be priced is said to have failed, never left "updating" (user, 2026-12-15). */
describe("quoteFailed", () => {
  beforeEach(() => {
    useCartStore.setState({ lines: [line], totals: null, quoteFailed: false, syncing: false });
  });

  it("a read that fails, leaving lines without totals, marks the bag failed", async () => {
    await expect(runQueuedCart(() => Promise.reject(new Error("503")))).rejects.toThrow("503");
    expect(useCartStore.getState().syncing).toBe(false);
    expect(useCartStore.getState().quoteFailed).toBe(true);
  });

  it("an empty bag, or one with totals, is never marked failed", () => {
    useCartStore.setState({ lines: [] });
    markQuoteFailedIfUnpriced();
    expect(useCartStore.getState().quoteFailed).toBe(false);
    useCartStore.setState({ lines: [line], totals: { subtotal: 120 } as never });
    markQuoteFailedIfUnpriced();
    expect(useCartStore.getState().quoteFailed).toBe(false);
  });

  it("the next try clears it", () => {
    useCartStore.setState({ quoteFailed: true });
    useCartStore.getState().setSyncing(true);
    expect(useCartStore.getState().quoteFailed).toBe(false);
    useCartStore.getState().setSyncing(false);
  });
});
