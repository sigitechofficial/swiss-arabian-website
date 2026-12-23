import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/useAuthStore";

const api = vi.hoisted(() => ({ create: vi.fn(), toast: vi.fn() }));
vi.mock("../api/reviews.service", () => ({ createCustomerReview: api.create }));
vi.mock("@/components/ui/Toaster", () => ({ toast: api.toast }));
vi.mock("next/navigation", () => ({ usePathname: () => "/products/oud" }));
vi.mock("@/lib/i18n/useLocaleRouter", () => ({ useLocaleRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/features/markets/hooks/useSelectedCatalogMarket", () => ({
  useSelectedCatalogMarket: () => ({ zoneCode: "URD1" }),
}));
const copy = vi.hoisted(() => ({
  live: "live",
  pending: "pending",
  errors: { rating: "rate it", body: "write more", name: "your name", honest: "confirm" },
}));
vi.mock("../i18n/reviewsCopy", () => ({ useReviewsCopy: () => copy }));

import { useWriteReview } from "./useWriteReview";

// Page size, 2026-12-23: the form's checks are loaded when it opens, not with the product page.
describe("useWriteReview", () => {
  const onClose = vi.fn();
  const open = () =>
    renderHook(() => useWriteReview({ open: true, onClose, productId: "p1", anchor: "pdp-reviews" }));

  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({ isAuthenticated: true, user: { fullName: "Test Shopper" } } as never);
  });

  it("still refuses a review that is too short, in the page's words, and sends nothing", async () => {
    const { result } = open();
    act(() => result.current.form.setValue("body", "Nice"));
    await act(() => result.current.submit());

    await waitFor(() => expect(result.current.form.getFieldState("body").error?.message).toBe("write more"));
    expect(api.create).not.toHaveBeenCalled();
  });

  it("sends a complete review", async () => {
    api.create.mockResolvedValueOnce({ status: "PENDING" });
    const { result } = open();
    act(() => result.current.form.setValue("body", "Lovely and long lasting oud."));
    await act(() => result.current.submit());

    expect(api.create).toHaveBeenCalledWith(
      expect.objectContaining({ productId: "p1", rating: 5, body: "Lovely and long lasting oud.", displayName: "Test Shopper" }),
      "URD1",
    );
    expect(api.toast).toHaveBeenCalledWith("pending", "success");
    expect(onClose).toHaveBeenCalled();
  });
});
