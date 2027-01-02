import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../hooks/useGiftCardMutations", () => {
  const idle = { isPending: false, mutateAsync: vi.fn() };
  return { useGiftCardMutations: () => ({ apply: idle, remove: idle, balance: idle, cartId: "c1", checkoutSessionId: null }) };
});
vi.mock("@/features/markets/hooks/useMarketCurrency", () => ({ useMarketCurrency: () => "AED" }));

import { GiftCardForm } from "./GiftCardForm";

describe("GiftCardForm", () => {
  it("has no separate balance check: Apply already shows what the card takes (owner 2027-01-02)", () => {
    render(<GiftCardForm />);
    fireEvent.change(screen.getByPlaceholderText("Enter gift card"), { target: { value: "GIFT-1" } });
    expect(screen.queryByText("Check balance")).toBeNull();
  });

  it("shows what is left on an applied card after this order", () => {
    render(
      <GiftCardForm
        snapshot={{
          v: 1,
          computedAt: null,
          context: { currencyCode: "AED" },
          applied: [],
          lineAllocations: [],
          totals: { discountTotal: "0" },
          rejected: [],
          giftCards: [{ usageId: "u1", maskedCode: "••••XM", amount: "120.00", remainingBalance: "80.00", currencyCode: "AED" }],
        } as never}
      />,
    );
    expect(screen.getByText(/80/)).toHaveTextContent(/left on the card/);
  });
});
