import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PromotionApplied, PromotionSnapshotV1 } from "../types/promotions";

const calls = vi.hoisted(() => ({ apply: vi.fn(), remove: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/cart",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/features/cart/hooks/useCouponMutations", () => ({
  useCouponMutations: () => ({
    apply: { mutateAsync: calls.apply, isPending: false, variables: undefined },
    remove: { mutateAsync: calls.remove, isPending: false, variables: undefined },
    cartId: "cart-1",
  }),
}));

import { useCartStore } from "@/stores/useCartStore";
import { listedCouponSaving } from "../utils/appliedOffers";
import { CouponForm } from "./CouponForm";

const code = (name: string, more: Partial<PromotionApplied> = {}): PromotionApplied =>
  ({ kind: "COUPON", code: name, label: `${name} offer`, discountType: "PERCENTAGE", level: "ORDER", amount: "20.00", ...more }) as PromotionApplied;
const delivery = code("FREESHIP", { discountType: "FREE_SHIPPING", level: "SHIPPING", amount: "15.00" });
const snapshot = (...applied: PromotionApplied[]) => ({ applied, context: { currencyCode: "AED" } }) as PromotionSnapshotV1;
const show = (promotions: PromotionSnapshotV1) => act(() => useCartStore.setState({ promotions, syncing: false }));

beforeEach(() => {
  calls.apply.mockReset();
  calls.remove.mockReset().mockResolvedValue({});
  show(snapshot());
});

describe("several codes on one bag (Ali, 30 Dec 2026)", () => {
  it("lists each code with its own saving and its own Remove", async () => {
    const user = userEvent.setup();
    show(snapshot(code("SAVE10"), delivery));
    render(<CouponForm />);

    const rows = within(screen.getByRole("list", { name: "Your promo codes" })).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringMatching(/SAVE10.*20/),
      expect.stringMatching(/FREESHIP.*15/),
    ]);
    // The field adds one more; it does not replace.
    expect(screen.getByPlaceholderText("Add another code")).toBeEnabled();
    expect(screen.queryByRole("button", { name: /replace/i })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Remove FREESHIP" }));
    expect(calls.remove).toHaveBeenCalledExactlyOnceWith("FREESHIP");
  });

  it("says which code took the place of which", async () => {
    const user = userEvent.setup();
    show(snapshot(code("SAVE10")));
    calls.apply.mockImplementation(() => {
      const promotions = snapshot(code("SAVE20", { amount: "40.00" }));
      show(promotions);
      return Promise.resolve({ promotions });
    });
    render(<CouponForm />);
    await user.type(screen.getByRole("textbox"), "save20");
    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText("SAVE20 is used instead of SAVE10: they can’t be used together.")).toBeInTheDocument();
  });

  it("says nothing was replaced when the new code joins the others", async () => {
    const user = userEvent.setup();
    show(snapshot(code("SAVE10")));
    calls.apply.mockImplementation(() => {
      const promotions = snapshot(code("SAVE10"), delivery);
      show(promotions);
      return Promise.resolve({ promotions });
    });
    render(<CouponForm />);
    await user.type(screen.getByRole("textbox"), "freeship");
    await user.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(2));
    expect(screen.queryByText(/used instead/)).toBeNull();
  });

  it("counts every code's saving, so the totals need no second Discount row", () => {
    const data = snapshot(code("SAVE10"), code("SAVE5", { amount: "9.00" }), delivery);
    expect(listedCouponSaving(data)).toBe(29);
    expect(listedCouponSaving(data, "delivery")).toBe(15);
  });

  it("shows a ladder code once when it takes money off and delivery too", () => {
    show(snapshot(code("STEPS"), code("STEPS", { discountType: "FREE_SHIPPING", level: "SHIPPING", amount: "15.00" })));
    render(<CouponForm />);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByRole("listitem")).toHaveTextContent(/35/);
  });
});
