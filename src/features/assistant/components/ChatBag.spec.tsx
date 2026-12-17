import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChatBag } from "./ChatBag";

const setLineQuantity = vi.fn();
const removeLine = vi.fn();
const bag = {
  current: {} as Record<string, unknown>,
};

const rose = {
  cartItemId: "c1",
  variantId: "v1",
  sku: "ROSE01",
  slug: "rose-01",
  title: "ROSE 01",
  sizeLabel: "CPO - 12 ML",
  unitPrice: 120,
  currency: "AED",
  quantity: 2,
  isSellable: true,
};

vi.mock("@/features/cart/hooks/useBag", () => ({ useBag: () => bag.current }));
// The bag's own pieces: the chat must draw exactly these, with the line and the bag's offers.
vi.mock("@/features/promotions/components/PromoLinePrice", () => ({
  PromoLinePrice: ({ line, snapshot }: { line: { sku: string }; snapshot: unknown }) => (
    <p data-promo-line-price={line.sku} data-snapshot={snapshot ? "yes" : "no"} />
  ),
}));
vi.mock("@/features/promotions/components/LineOfferTags", () => ({
  LineOfferTags: ({ line }: { line: { sku: string } }) => <p data-line-offer-tags={line.sku} />,
}));
vi.mock("@/features/promotions/components/BundleLinePill", () => ({
  BundleLinePill: ({ pill }: { pill: { label: string } | null }) => (pill ? <p data-bundle-pill>{pill.label}</p> : null),
}));
vi.mock("@/features/promotions/components/GiftWithPurchase", () => ({
  GiftWithPurchase: ({ surface }: { surface: string }) => <p data-gift={surface} />,
}));

function setBag(overrides: Record<string, unknown> = {}) {
  bag.current = {
    orderedLines: [rose],
    promotions: { v: 1 },
    completedBundlePill: () => ({ label: "Part of a bundle · 20% off" }),
    setLineQuantity,
    removeLine,
    amountDue: 192,
    currency: "AED",
    checkoutBlocked: false,
    syncing: false,
    ...overrides,
  };
}

describe("ChatBag: the bag's lines in the chat (user, 2026-12-15)", () => {
  beforeEach(() => {
    setLineQuantity.mockReset();
    removeLine.mockReset();
    setBag();
  });

  it("draws each line with the bag's own price, offer tags, bundle pill and the free gift", () => {
    render(<ChatBag accent="bg-brand-accent" />);
    const line = document.querySelector("[data-assistant-bag-line]") as HTMLElement;
    expect(line.querySelector("[data-promo-line-price='ROSE01']")).toHaveAttribute("data-snapshot", "yes");
    expect(line.querySelector("[data-line-offer-tags='ROSE01']")).not.toBeNull();
    expect(within(line).getByText("Part of a bundle · 20% off")).toBeInTheDocument();
    expect(within(line).getByText("CPO - 12 ML")).toBeInTheDocument();
    expect(within(line).getByRole("link", { name: "ROSE 01" })).toHaveAttribute("href", expect.stringContaining("/products/rose-01"));
    expect(document.querySelector("[data-gift='drawer']")).not.toBeNull();
  });

  it("an unavailable line says so instead of a price and cannot change quantity", () => {
    setBag({ orderedLines: [{ ...rose, isSellable: false }] });
    render(<ChatBag accent="bg-brand-accent" />);
    expect(screen.getByText("Unavailable")).toBeInTheDocument();
    expect(document.querySelector("[data-promo-line-price]")).toBeNull();
    expect(screen.getByRole("button", { name: /increase/i })).toBeDisabled();
  });

  it("at the line's limit, + is off and the bag's limit note shows", () => {
    setBag({ orderedLines: [{ ...rose, maxQuantity: 2, limitedBy: "STOCK" }] });
    render(<ChatBag accent="bg-brand-accent" />);
    expect(screen.getByRole("button", { name: /increase/i })).toBeDisabled();
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("the stepper and Remove act on the real bag, named as the bag names them", async () => {
    const user = userEvent.setup();
    render(<ChatBag accent="bg-brand-accent" />);
    await user.click(screen.getByRole("button", { name: /decrease/i }));
    expect(setLineQuantity).toHaveBeenCalledWith(rose, 1);
    await user.click(screen.getByRole("button", { name: /increase/i }));
    expect(setLineQuantity).toHaveBeenCalledWith(rose, 3);
    await user.click(screen.getByRole("button", { name: /remove rose 01/i }));
    expect(removeLine).toHaveBeenCalledWith(rose);
  });
});
