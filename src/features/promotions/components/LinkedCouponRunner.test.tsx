import { act, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCartStore } from "@/stores/useCartStore";
import { LinkedCouponRunner } from "./LinkedCouponRunner";

const seen = vi.hoisted(() => ({ apply: vi.fn(), toast: vi.fn(), push: vi.fn() }));
vi.mock("@/features/cart/hooks/useCouponMutations", () => ({
  useCouponMutations: () => ({ apply: { mutateAsync: seen.apply }, cartId: useCartStore.getState().cartId }),
}));
vi.mock("@/features/markets/hooks/useMarketCurrency", () => ({ useMarketCurrency: () => "AED" }));
vi.mock("@/components/ui/Toaster", () => ({
  toast: (message: string, _tone: string, action?: { onClick: () => void }) => seen.toast(message, action),
  toastSuccess: (message: string) => seen.toast(message),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/cart", useRouter: () => ({ push: seen.push }) }));

type Lines = ReturnType<typeof useCartStore.getState>["lines"];
const bagOf = (quantity: number) =>
  act(() => useCartStore.setState({ cartId: "c1", syncing: false, lines: [{ variantId: "v1", quantity }] as unknown as Lines }));
const refuse = (code: string) => new ApiClientError(422, { code } as never);

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  seen.apply.mockResolvedValue({});
  useAuthStore.setState({ bootstrapped: true, isAuthenticated: false });
  useCartStore.setState({ cartId: null, lines: [], syncing: false, promotions: null });
  document.cookie = "sa_link_coupon=SARA%2010; path=/";
});

describe("LinkedCouponRunner", () => {
  it("says the code waits, then puts it on a guest's bag once", async () => {
    render(<LinkedCouponRunner />);
    expect(seen.toast.mock.calls[0][0]).toContain("SARA 10");
    expect(seen.apply).not.toHaveBeenCalled();
    expect(document.cookie).not.toContain("sa_link_coupon");
    bagOf(1);
    await waitFor(() => expect(seen.toast).toHaveBeenCalledTimes(2));
    bagOf(2);
    expect(seen.apply.mock.calls).toEqual([["SARA 10"]]);
    expect(sessionStorage.length).toBe(0);
  });

  it("waits over the next page too", () => {
    render(<LinkedCouponRunner />).unmount();
    render(<LinkedCouponRunner />);
    expect(seen.toast).toHaveBeenCalledTimes(1);
    bagOf(1);
    expect(seen.apply).toHaveBeenCalledWith("SARA 10");
  });

  it("tries again when the bag grows to the minimum, and says so once", async () => {
    seen.apply.mockRejectedValue(refuse("COUPON_NOT_APPLICABLE_MIN_ORDER"));
    render(<LinkedCouponRunner />);
    bagOf(1);
    await waitFor(() => expect(seen.toast).toHaveBeenCalledTimes(2));
    bagOf(2);
    await waitFor(() => expect(seen.apply).toHaveBeenCalledTimes(2));
    seen.apply.mockResolvedValue({});
    bagOf(3);
    await waitFor(() => expect(sessionStorage.length).toBe(0));
    expect(seen.toast).toHaveBeenCalledTimes(3);
  });

  it.each(["COUPON_EXPIRED", "COUPON_NOT_APPLICABLE_BRAND_ZONE_MISMATCH"])("gives up a code no bag can make valid: %s", async (code) => {
    seen.apply.mockRejectedValue(refuse(code));
    render(<LinkedCouponRunner />);
    bagOf(1);
    await waitFor(() => expect(sessionStorage.length).toBe(0));
    bagOf(2);
    expect(seen.apply).toHaveBeenCalledTimes(1);
  });

  it("offers sign-in for a code of signed-in shoppers and keeps it", async () => {
    seen.apply.mockRejectedValue(refuse("COUPON_REQUIRES_LOGIN"));
    render(<LinkedCouponRunner />);
    bagOf(1);
    await waitFor(() => expect(seen.toast).toHaveBeenCalledTimes(2));
    seen.toast.mock.calls[1][1].onClick();
    expect(seen.push).toHaveBeenCalledWith("/login?returnTo=%2Fcart");
    expect(sessionStorage.getItem("sa-pending-coupon")).toBe("SARA 10");
  });
});
