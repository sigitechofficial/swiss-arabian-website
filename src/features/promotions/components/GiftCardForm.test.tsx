import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../hooks/useGiftCardMutations", () => {
  const idle = { isPending: false, mutateAsync: vi.fn() };
  return { useGiftCardMutations: () => ({ apply: idle, remove: idle, balance: idle, cartId: "c1", checkoutSessionId: null }) };
});
vi.mock("@/features/markets/hooks/useMarketCurrency", () => ({ useMarketCurrency: () => "AED" }));

import { GiftCardForm } from "./GiftCardForm";

describe("GiftCardForm", () => {
  it("offers Check balance only once there is a code to check (owner 2026-12-17)", () => {
    render(<GiftCardForm />);
    expect(screen.queryByText("Check balance")).toBeNull();
    fireEvent.change(screen.getByPlaceholderText("Enter gift card"), { target: { value: "GIFT-1" } });
    expect(screen.getByText("Check balance")).toBeInTheDocument();
  });
});
