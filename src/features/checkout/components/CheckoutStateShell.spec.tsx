import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CheckoutStateShell } from "./CheckoutStateShell";

/**
 * The checkout screens use the site's one breadcrumb (as collection, product and bag pages do;
 * user 2026-12-15): Home, the steps before, then the current page, which is not a link.
 */
describe("CheckoutStateShell breadcrumb", () => {
  it("payment step: Home / Bag / Payment, with only the current page unlinked", () => {
    render(
      <CheckoutStateShell current="Payment" trail={[{ href: "/cart", label: "Bag" }]}>
        <h1>Payment</h1>
      </CheckoutStateShell>,
    );
    const nav = screen.getByRole("navigation");
    const items = within(nav).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(["Home", "Bag", "Payment"]);
    expect(within(nav).getByRole("link", { name: "Bag" }).getAttribute("href")).toMatch(/\/cart$/);
    expect(items[2].getAttribute("aria-current")).toBe("page");
    expect(within(items[2]).queryByRole("link")).toBeNull();
  });

  it("without a trail: Home / current", () => {
    render(
      <CheckoutStateShell current="Order confirmed">
        <p>Thanks</p>
      </CheckoutStateShell>,
    );
    const items = within(screen.getByRole("navigation")).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(["Home", "Order confirmed"]);
  });
});
