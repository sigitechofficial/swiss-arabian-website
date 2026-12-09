import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";

const nav = vi.hoisted(() => ({ push: vi.fn() }));
const apply = vi.hoisted(() => ({ mutateAsync: vi.fn(), isPending: false, variables: undefined }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push, replace: nav.push, prefetch: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/cart",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/features/cart/hooks/useCouponMutations", () => ({
  useCouponMutations: () => ({ apply, remove: { mutateAsync: vi.fn(), isPending: false }, cartId: "cart-1" }),
}));

import { CouponForm } from "./CouponForm";
import { peekPendingCoupon } from "../utils/pendingCoupon";

beforeEach(() => {
  nav.push.mockReset();
  window.sessionStorage.clear();
  apply.mutateAsync
    .mockReset()
    .mockRejectedValue(new ApiClientError(401, { code: "COUPON_REQUIRES_LOGIN", message: "Login required" }));
});

describe("a guest applies a code that needs sign-in (C74)", () => {
  it("says why, keeps the code, and links to sign-in that comes back and applies it", async () => {
    const user = userEvent.setup();
    render(<CouponForm />);
    await user.type(screen.getByRole("textbox", { name: /promo code/i }), "WELCOME10");
    await user.click(screen.getByRole("button", { name: /apply/i }));

    expect(await screen.findByText(/WELCOME10 is for signed-in shoppers/)).toBeInTheDocument();
    // No jump away from the bag: the shopper reads the reason and chooses.
    expect(nav.push).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: /promo code/i })).toHaveValue("WELCOME10");
    const link = screen.getByRole("link", { name: /sign in to use it/i });
    expect(link.getAttribute("href")).toContain("/login?returnTo=%2Fcart");
    // Kept for after sign-in (or sign-up), where the bag applies it.
    expect(peekPendingCoupon()).toBe("WELCOME10");
  });
});
