import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CheckoutDispatchLine } from "./CheckoutDispatchLine";

const delivery = vi.hoisted(() => ({ current: null as unknown }));
const minutesLeft = vi.hoisted(() => ({ current: null as number | null, asked: [] as unknown[] }));

vi.mock("@/features/markets/hooks/useMarketDelivery", () => ({ useMarketDelivery: () => ({ delivery: delivery.current }) }));
vi.mock("@/features/catalog/hooks/useOrderCutoff", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/catalog/hooks/useOrderCutoff")>()),
  useMinutesToCutoff: (cutoff: unknown) => {
    minutesLeft.asked.push(cutoff);
    return cutoff ? minutesLeft.current : null;
  },
}));

const CUTOFF = { time: "15:00", weekdays: [1, 2, 3, 4, 5] };

beforeEach(() => {
  delivery.current = { standard: { methodCode: "standard", orderCutoff: CUTOFF } };
  minutesLeft.current = 135;
  minutesLeft.asked = [];
});

/** Checkout's "Order within … for dispatch today." (owner 2027-01-01): the product page's cut-off, at checkout. */
describe("CheckoutDispatchLine", () => {
  it("counts down to the market's cut-off for the chosen method that has it", () => {
    render(<CheckoutDispatchLine methodCode="standard" />);
    expect(screen.getByRole("status").textContent).toMatch(/2.*15/);
    expect(minutesLeft.asked).toContainEqual(CUTOFF);
  });

  it("says nothing for another method, once the cut-off has passed, or without a cut-off", () => {
    const { container, rerender } = render(<CheckoutDispatchLine methodCode="express" />);
    expect(container).toBeEmptyDOMElement();
    minutesLeft.current = null;
    rerender(<CheckoutDispatchLine methodCode="standard" />);
    expect(container).toBeEmptyDOMElement();
    delivery.current = { standard: { methodCode: "standard", orderCutoff: null } };
    minutesLeft.current = 135;
    rerender(<CheckoutDispatchLine methodCode="standard" />);
    expect(container).toBeEmptyDOMElement();
  });
});
