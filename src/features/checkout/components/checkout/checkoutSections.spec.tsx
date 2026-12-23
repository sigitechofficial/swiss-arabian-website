import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CheckoutContact } from "./CheckoutContact";
import { CheckoutPayment } from "./CheckoutPayment";

vi.mock("@/features/site-pages/hooks/usePolicyLinks", () => ({ usePolicyLinks: () => ({}) }));
vi.mock("../../hooks/useCheckoutSignIn", () => ({ useCheckoutSignIn: () => ({ show: true, href: "/login?next=/checkout" }) }));

const cardMethod = {
  zonePaymentMethodId: "m-card",
  paymentMethodId: "p-card",
  providerCode: "stripe",
  methodCode: "card",
  displayName: "Credit or debit card",
  isDefault: true,
};

const paymobCard = {
  zonePaymentMethodId: "m-paymob",
  paymentMethodId: "p-paymob",
  providerCode: "paymob",
  methodCode: "card",
  displayName: "Credit or debit card",
  isDefault: true,
};

function renderPayment(props: Partial<Parameters<typeof CheckoutPayment>[0]> = {}) {
  return render(
    <CheckoutPayment
      currency="AED"
      methods={[cardMethod]}
      countryCode="AE"
      selectedId="m-card"
      status="ready"
      submitting={false}
      errorMsg={null}
      onRetry={vi.fn()}
      onSelect={vi.fn()}
      canSubmit={false}
      ctaLabel="Place order"
      amountPayable={1628}
      {...props}
    />,
  );
}

// Owner, 2026-12-22: the email "separated like this" (a Contact card above Delivery); "why the payment
// card layout is different, the other cards don't have a background"; the card form's failure was
// said twice (in its row and again under Pay).
describe("checkout sections", () => {
  afterEach(cleanup);

  it("Contact is its own section: the email and the way to sign in", () => {
    render(<CheckoutContact email="" onEmail={vi.fn()} />);
    const section = screen.getByRole("region", { name: "Contact" });
    expect(within(section).getByRole("textbox", { name: "Email" })).toHaveAttribute("name", "email");
    expect(within(section).getByRole("link", { name: "Sign in" })).toHaveAttribute("href", expect.stringContaining("/login"));
  });

  it("Payment uses the same section shell as the other steps", () => {
    renderPayment();
    const heading = screen.getByRole("heading", { level: 2, name: "Payment" });
    const section = heading.closest("section");
    expect(section).not.toBeNull();
    expect(section).toHaveClass("bg-white");
  });

  it("a card form that did not load is said once, in its row, never again under the button", () => {
    // A Paymob card form opens its own Pay button under the section (the owner's screenshot).
    const { container } = renderPayment({ methods: [paymobCard], selectedId: "m-paymob", inlineFormFailed: true, payWait: "failed" });
    expect(screen.getAllByText(/couldn.t load|didn.t load|did not load/i)).toHaveLength(1);
    expect(screen.getByRole("alert")).toHaveAttribute("id", "pay-form-issue");
    expect(container.querySelector("#pay-wait-note")).toBeNull();
    expect(screen.getByRole("button", { name: /Pay/ })).toHaveAttribute("aria-describedby", "pay-form-issue");
  });
});
