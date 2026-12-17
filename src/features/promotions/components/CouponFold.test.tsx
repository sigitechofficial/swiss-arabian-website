import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CouponFold } from "./CouponFold";

afterEach(cleanup);

describe("CouponFold as a link (owner 2026-12-17: + Redeem a gift card)", () => {
  it("is one closed line until opened, and open while a card is applied", () => {
    const { container, rerender } = render(
      <CouponFold label="Redeem a gift card" asLink>
        <input aria-label="code" />
      </CouponFold>,
    );
    const fold = container.querySelector("details")!;
    expect(screen.getByText("Redeem a gift card").closest("summary")).not.toBeNull();
    expect(fold.open).toBe(false);
    rerender(
      <CouponFold label="Redeem a gift card" asLink open>
        <input aria-label="code" />
      </CouponFold>,
    );
    expect(fold.open).toBe(true);
  });
});
