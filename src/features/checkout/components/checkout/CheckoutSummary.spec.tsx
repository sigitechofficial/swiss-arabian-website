import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { CheckoutSummary } from "./CheckoutSummary";

// The summary's own layout is under test; its forms and money rows have their own tests.
vi.mock("@/features/promotions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/promotions")>()),
  AppliedCampaigns: () => null,
  CouponForm: () => <form data-coupon-form />,
  GiftCardForm: () => <form data-gift-card-form />,
  GiftWithPurchase: () => null,
  MoneySummary: () => <dl data-money-summary />,
  PromoLinePrice: () => <p data-promo-line-price />,
  PromotionProgressRail: () => null,
}));
vi.mock("@/features/loyalty/components/LoyaltyCheckoutReservation", () => ({ LoyaltyCheckoutReservation: () => null }));
vi.mock("@/features/employeeBenefits/components/StaffDiscountSummary", () => ({ StaffDiscountSummary: () => null }));
vi.mock("@/features/promotions/hooks/useGiftAwards", () => ({ useSavingsTotal: () => 0 }));
vi.mock("@/features/promotions/utils/setBundlePresentation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/promotions/utils/setBundlePresentation")>()),
  setBundleLinePill: () => ({ kind: "part", percentOff: 20 }),
}));
vi.mock("@/features/promotions/components/BagGoalsLoading", () => ({ BagGoalsLoading: () => null }));
vi.mock("@/features/promotions/components/BundleLinePill", () => ({
  BundleLinePill: ({ pill }: { pill: unknown }) => (pill ? <p data-bundle-line-pill /> : null),
}));

const line = {
  cartItemId: "c1",
  variantId: "v1",
  slug: "rose-01",
  title: "ROSE 01",
  unitPrice: 120,
  currency: "AED",
  quantity: 1,
};

function renderSummary(open: boolean) {
  return render(
    <CheckoutSummary
      open={open}
      orderableLines={[line]}
      leftOutCount={0}
      subtotal={120}
      promoSnapshot={null}
      currency="AED"
      session={null}
      onCheckoutSession={() => undefined}
      discount={0}
      shippingFee={0}
      shipDiscount={0}
      tax={0}
      total={96}
      amountPayable={96}
      giftCards={[]}
      warnings={[]}
    />,
  );
}

describe("CheckoutSummary (user, 2026-12-15)", () => {
  it("on phones, closed, folds the items and totals but never the promo code and gift card fields", () => {
    renderSummary(false);
    const coupon = document.querySelector("[data-coupon-form]") as HTMLElement;
    const giftCard = document.querySelector("[data-gift-card-form]") as HTMLElement;
    expect(coupon.closest("[data-summary-fold]")).toBeNull();
    expect(giftCard.closest("[data-summary-fold]")).toBeNull();
    expect(screen.getByText("ROSE 01").closest("[data-summary-fold]")).not.toBeNull();
    expect(
      (document.querySelector("[data-money-summary]") as HTMLElement).closest("[data-summary-fold]"),
    ).not.toBeNull();
  });

  it("open, nothing folds", () => {
    renderSummary(true);
    expect(document.querySelector("[data-summary-fold]")).toBeNull();
  });

  it("a bundle line carries the bag's one bundle pill, not its own split tags", () => {
    renderSummary(true);
    expect(document.querySelectorAll("[data-bundle-line-pill]")).toHaveLength(1);
  });
});
