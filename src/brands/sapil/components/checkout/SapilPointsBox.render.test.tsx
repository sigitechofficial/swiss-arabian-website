import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";
import { SapilPointsBox } from "./SapilPointsBox";

const state = vi.hoisted(() => ({ loyaltyOn: true, redemption: {} as Record<string, unknown> }));

vi.mock("@/lib/brand/features", () => ({ brandFeatureEnabled: () => state.loyaltyOn }));
vi.mock("@/features/loyalty/hooks/useLoyaltyRedemption", () => ({ useLoyaltyRedemption: () => state.redemption }));
vi.mock("@/features/loyalty/hooks/useLoyaltyAccount", () => ({ useLoyaltyAccount: () => ({ wallet: { data: { availableValue: 12.5, currencyCode: "AED" } } }) }));
vi.mock("@/features/markets/hooks/useMarketCurrency", () => ({ useMarketCurrency: () => "AED" }));
vi.mock("../commerce/shared", () => ({ useSapilMoney: () => (n: number, c: string) => `${c} ${n}` }));

const quote = (over: Record<string, unknown> = {}) => ({
  enabled: true,
  eligible: true,
  availablePoints: 1250,
  minimumRedeemPoints: 100,
  incrementPoints: 50,
  maxRedeemablePoints: 1000,
  appliedPoints: 0,
  appliedAmount: 0,
  currencyCode: "AED",
  reason: null,
  reasonMessage: null,
  ...over,
});

function setRedemption(over: Record<string, unknown> = {}) {
  state.redemption = {
    quote: quote(),
    hidden: false,
    cartId: "cart-1",
    adjusted: false,
    acknowledgeAdjustment: vi.fn(),
    apply: { mutateAsync: vi.fn().mockResolvedValue({}), isPending: false },
    remove: { mutateAsync: vi.fn().mockResolvedValue({}), isPending: false },
    ...over,
  };
}

describe("SapilPointsBox", () => {
  beforeEach(() => {
    state.loyaltyOn = true;
    setRedemption();
  });

  it("stays hidden while the brand's loyalty is switched off", () => {
    state.loyaltyOn = false;
    const { container } = render(<SapilPointsBox />);
    expect(container.innerHTML).toBe("");
  });

  it("offers the switch, off, with the points available; switching on uses the most", async () => {
    render(<SapilPointsBox />);
    expect(screen.getByText("1,250 points available · worth AED 12.5")).toBeTruthy();
    const toggle = screen.getByRole("switch", { name: /Use my reward points/ });
    expect((toggle as HTMLInputElement).checked).toBe(false);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("spinbutton")).toBeNull();
    fireEvent.click(toggle);
    await waitFor(() => expect((state.redemption.apply as { mutateAsync: ReturnType<typeof vi.fn> }).mutateAsync).toHaveBeenCalledWith(1000));
  });

  it("shows applied points with the switch on; switching off keeps them", async () => {
    setRedemption({ quote: quote({ appliedPoints: 1000, appliedAmount: 10 }) });
    render(<SapilPointsBox />);
    expect(screen.getByText("1,000 points applied")).toBeTruthy();
    expect(screen.getByText("−AED 10")).toBeTruthy();
    const toggle = screen.getByRole("switch", { name: /Use my reward points/ });
    expect((toggle as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByRole("button", { name: "Change" })).toBeNull();
    fireEvent.click(toggle);
    await waitFor(() => expect((state.redemption.remove as { mutateAsync: ReturnType<typeof vi.fn> }).mutateAsync).toHaveBeenCalled());
  });

  it("explains a refusal in the shopper's words", async () => {
    const apply = { mutateAsync: vi.fn().mockRejectedValue(new ApiClientError(422, { code: "INSUFFICIENT_POINTS", message: "x" })), isPending: false };
    setRedemption({ apply });
    render(<SapilPointsBox />);
    fireEvent.click(screen.getByRole("switch", { name: /Use my reward points/ }));
    expect(await screen.findByText("You don’t have enough points.")).toBeTruthy();
  });

  it("says why points can't be used when the bag doesn't qualify", () => {
    setRedemption({ quote: quote({ eligible: false, reason: "CART_NOT_QUALIFIED", reasonMessage: "server text" }) });
    render(<SapilPointsBox />);
    expect(screen.getByText("Reward points can’t be used on this bag yet.")).toBeTruthy();
  });
});
