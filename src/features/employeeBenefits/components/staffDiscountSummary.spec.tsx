import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { readEmployeeCheckout } from "../types/employeeCheckout";
import { StaffDiscountSummary } from "./StaffDiscountSummary";
import { aed } from "@/test/money";

const quotedView = readEmployeeCheckout({
  authorized: true,
  eligible: true,
  affiliationName: "Staff Discount 50%",
  pricingApplied: false,
  financialPosting: "DISABLED",
  stacking: "NO_CONFLICT",
  accounting: { stage: "QUOTED_NOT_APPLIED" },
  lines: [
    {
      sku: "ELIGIBLE",
      status: "NOT_APPLIED",
      percent: "50.00",
      originalUnitPrice: "200.00",
      staffDiscountAmount: "100.00",
      finalLineTotal: "100.00",
    },
    {
      sku: "OTHER",
      status: "INELIGIBLE",
      percent: null,
      originalUnitPrice: "80.00",
      staffDiscountAmount: "0.00",
      finalLineTotal: "80.00",
    },
  ],
  breakdown: {
    originalMerchandiseSubtotal: "200.00",
    staffDiscount: "0.00",
    quotedStaffDiscount: "100.00",
    promotionDiscount: "0.00",
    merchandiseAfterDiscounts: "200.00",
    shipping: "0.00",
    includedVat: "0.00",
    commerceTotal: "200.00",
    giftCardApplied: "40.00",
    loyaltyApplied: "20.00",
    amountPayable: "140.00",
  },
  allowance: {
    d365AmountLimit: "5000",
    d365AmountUsed: "505",
    d365BalanceRemaining: "4495",
    d365BalancesAreAuthoritative: true,
    otherProvisionalHolds: "0.00",
    thisPurchaseConsumption: "0.00",
    projectedRemaining: "4495.00",
    projectedIsAuthoritative: false,
    fits: true,
    websiteHold: "NONE",
  },
});

const appliedView = readEmployeeCheckout({
  authorized: true,
  eligible: true,
  affiliationName: "Staff Discount 50%",
  pricingApplied: true,
  financialPosting: "DISABLED",
  platformPurchase: "ALLOWED_D365_POSTING_PENDING",
  accounting: { stage: "PROVISIONAL_HOLD" },
  lines: [
    {
      sku: "ELIGIBLE",
      status: "APPLIED",
      percent: "50.00",
      originalUnitPrice: "200.00",
      staffDiscountAmount: "100.00",
      finalLineTotal: "100.00",
    },
  ],
  breakdown: {
    originalMerchandiseSubtotal: "200.00",
    staffDiscount: "100.00",
    quotedStaffDiscount: "100.00",
    promotionDiscount: "0.00",
    merchandiseAfterDiscounts: "100.00",
    shipping: "0.00",
    includedVat: "4.76",
    commerceTotal: "100.00",
    giftCardApplied: "40.00",
    loyaltyApplied: "20.00",
    amountPayable: "40.00",
  },
  allowance: {
    d365AmountLimit: "5000",
    d365AmountUsed: "505",
    d365BalanceRemaining: "4495",
    d365BalancesAreAuthoritative: true,
    otherProvisionalHolds: "25.00",
    thisPurchaseConsumption: "100.00",
    projectedRemaining: "4370.00",
    projectedIsAuthoritative: false,
    fits: true,
    websiteHold: "HELD",
  },
});

const noDiscountView = readEmployeeCheckout({
  authorized: true,
  eligible: true,
  affiliationName: "Staff",
  pricingApplied: false,
  financialPosting: "DISABLED",
  lines: [
    {
      sku: "PLAIN",
      status: "INELIGIBLE",
      percent: null,
      originalUnitPrice: "200.00",
      staffDiscountAmount: "0.00",
      finalLineTotal: "200.00",
    },
  ],
  breakdown: {
    originalMerchandiseSubtotal: "200.00",
    staffDiscount: "0.00",
    quotedStaffDiscount: "0.00",
    merchandiseAfterDiscounts: "200.00",
    includedVat: "9.52",
    amountPayable: "200.00",
  },
  allowance: {
    d365AmountLimit: "5000",
    d365AmountUsed: "505",
    d365BalanceRemaining: "4495",
    thisPurchaseConsumption: "0.00",
    projectedRemaining: "4495.00",
    websiteHold: "NONE",
  },
  accounting: { stage: "NONE" },
});

describe("staff discount summary", () => {
  it("shows each discounted item with the old and the new price, and says it is only a preview", () => {
    render(<StaffDiscountSummary checkout={quotedView} currency="AED" />);
    expect(screen.getByText("Staff Discount 50%")).toBeInTheDocument();
    expect(screen.getByText("Preview only. This is not the amount you pay, and it is not deducted in D365.")).toBeInTheDocument();
    expect(screen.getByText("Staff 50% off")).toBeInTheDocument();
    expect(screen.getByText(`${aed("200.00")}`)).toBeInTheDocument();
    expect(screen.getByText(/No staff agreement/i)).toBeInTheDocument();
    expect(screen.getByText("Staff Discount (preview)")).toBeInTheDocument();
    expect(screen.queryByText(/E02783/)).not.toBeInTheDocument();
  });

  it("does not show the D365 balance, the projection or the allowance notes in the basket", () => {
    render(<StaffDiscountSummary checkout={appliedView} currency="AED" surface="checkout" />);
    expect(screen.queryByText("D365 balance")).not.toBeInTheDocument();
    expect(screen.queryByText("Website projection")).not.toBeInTheDocument();
    expect(screen.queryByText("Amount limit")).not.toBeInTheDocument();
    expect(screen.queryByText("Balance remaining (authoritative)")).not.toBeInTheDocument();
    expect(screen.queryByText("Estimated consumption for this purchase")).not.toBeInTheDocument();
    expect(screen.queryByText(/is not a payment method/)).not.toBeInTheDocument();
    expect(screen.queryByText("Website allowance temporarily reserved")).not.toBeInTheDocument();
  });

  it("keeps the allowance hold wording for the order record", () => {
    render(<StaffDiscountSummary checkout={appliedView} currency="AED" surface="order" />);
    expect(screen.getAllByText("Website allowance temporarily reserved").length).toBeGreaterThan(0);
  });

  it("says the discount is included once it is applied, not that it is a preview", () => {
    render(<StaffDiscountSummary checkout={appliedView} currency="AED" surface="checkout" />);
    expect(screen.getByText("Staff Discount 50%")).toBeInTheDocument();
    expect(screen.getByText("Your staff discount is included in the total.")).toBeInTheDocument();
    expect(screen.queryByText(/Preview only/)).not.toBeInTheDocument();
    expect(screen.getByText("Staff Discount")).toBeInTheDocument();
    expect(screen.getByText("Staff 50% off")).toBeInTheDocument();
    expect(screen.queryByText(`${aed("100.00")}%`)).not.toBeInTheDocument();
  });

  it("explains in words that a promotion wins, not a status code", () => {
    const blocked = readEmployeeCheckout({
      authorized: true,
      eligible: true,
      affiliationName: "Staff Discount 50%",
      pricingApplied: false,
      financialPosting: "DISABLED",
      stacking: "CONFLICT_NOT_STACKED",
      lines: [
        {
          sku: "PROMO1",
          status: "BLOCKED_BY_PROMOTION",
          percent: "50.00",
          originalUnitPrice: "110.00",
          staffDiscountAmount: "0.00",
          finalLineTotal: "110.00",
        },
      ],
      breakdown: {
        originalMerchandiseSubtotal: "110.00",
        staffDiscount: "0.00",
        quotedStaffDiscount: "0.00",
        promotionDiscount: "33.00",
        merchandiseAfterDiscounts: "77.00",
        includedVat: "0.00",
        amountPayable: "77.00",
      },
    });
    render(<StaffDiscountSummary checkout={blocked} currency="AED" />);
    expect(
      screen.getByText("Promotions take priority. The staff discount is added only to items without a promotion."),
    ).toBeInTheDocument();
    expect(screen.getByText("A promotion applies to this item, so the staff discount is not added.")).toBeInTheDocument();
    expect(screen.queryByText(/CONFLICT_NOT_STACKED/)).not.toBeInTheDocument();
    expect(screen.getByText("Other promotions")).toBeInTheDocument();
  });

  it("says the allowance does not cover the purchase when it is short", () => {
    const short = readEmployeeCheckout({
      authorized: true,
      eligible: true,
      affiliationName: "Staff Discount 50%",
      pricingApplied: false,
      financialPosting: "DISABLED",
      stacking: "NO_CONFLICT",
      lines: [
        {
          sku: "ELIGIBLE",
          status: "NOT_APPLIED",
          percent: "50.00",
          originalUnitPrice: "90.00",
          staffDiscountAmount: "45.00",
          finalLineTotal: "45.00",
        },
      ],
      breakdown: {
        originalMerchandiseSubtotal: "90.00",
        staffDiscount: "0.00",
        quotedStaffDiscount: "45.00",
        merchandiseAfterDiscounts: "90.00",
        includedVat: "4.50",
        amountPayable: "94.50",
      },
      allowance: {
        d365AmountLimit: "1000",
        d365AmountUsed: "1159",
        d365BalanceRemaining: "-159",
        thisPurchaseConsumption: "0.00",
        projectedRemaining: "-159.00",
        fits: false,
        websiteHold: "NONE",
      },
    });
    render(<StaffDiscountSummary checkout={short} currency="AED" />);
    expect(
      screen.getByText("Your staff allowance does not cover this purchase, so the discount is not added."),
    ).toBeInTheDocument();
    expect(screen.queryByText(`${aed("1000.00")}`)).not.toBeInTheDocument();
  });

  it("does not invent a discount for an authorized employee without one", () => {
    render(<StaffDiscountSummary checkout={noDiscountView} currency="AED" surface="checkout" />);
    // No staff price on this bag: no staff box at all (owner, 2027-01-01).
    expect(screen.queryByText("Staff discount is not available on this order.")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Staff discount")).not.toBeInTheDocument();
    expect(screen.queryByText("Staff Discount (preview)")).not.toBeInTheDocument();
    expect(screen.queryByText("Amount limit")).not.toBeInTheDocument();
    expect(screen.queryByText(`${aed("100.00")}`)).not.toBeInTheDocument();
  });

  it("says staff pricing was not applied when allowance tracking is unavailable", () => {
    const view = readEmployeeCheckout({
      authorized: true,
      eligible: true,
      affiliationName: "Staff Discount 50%",
      pricingApplied: false,
      financialPosting: "DISABLED",
      support: { retailMirror: "UNAVAILABLE", allowanceLedger: "UNAVAILABLE" },
      lines: [{ sku: "ARSH099001", status: "SYNC_INCOMPLETE", percent: null, originalUnitPrice: "280.00", staffDiscountAmount: "0.00", finalLineTotal: "280.00" }],
    });
    render(<StaffDiscountSummary checkout={view} currency="AED" surface="checkout" />);
    expect(screen.getByText("Staff Discount 50%")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Staff pricing was not applied. The retail discount offer and website allowance tracking are temporarily unavailable.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("50%")).not.toBeInTheDocument();
  });

  it("keeps different line percentages on their own lines", () => {
    const mixed = readEmployeeCheckout({
      authorized: true,
      eligible: true,
      affiliationName: "Staff",
      pricingApplied: false,
      financialPosting: "DISABLED",
      accounting: { stage: "QUOTED_NOT_APPLIED" },
      lines: [
        {
          sku: "FIFTY",
          status: "NOT_APPLIED",
          percent: "50.00",
          originalUnitPrice: "200.00",
          staffDiscountAmount: "100.00",
          finalLineTotal: "100.00",
        },
        {
          sku: "THIRTY",
          status: "NOT_APPLIED",
          percent: "30.00",
          originalUnitPrice: "200.00",
          staffDiscountAmount: "60.00",
          finalLineTotal: "140.00",
        },
      ],
      breakdown: {
        originalMerchandiseSubtotal: "400.00",
        staffDiscount: "0.00",
        quotedStaffDiscount: "160.00",
        merchandiseAfterDiscounts: "400.00",
        includedVat: "0.00",
        amountPayable: "400.00",
      },
    });
    render(<StaffDiscountSummary checkout={mixed} currency="AED" />);
    expect(screen.getByText("Staff 50% off")).toBeInTheDocument();
    expect(screen.getByText("Staff 30% off")).toBeInTheDocument();
    expect(screen.queryByText("Staff 50.00%")).not.toBeInTheDocument();
  });

  it("renders nothing for a normal customer and for a denied employee", () => {
    const { container, rerender } = render(<StaffDiscountSummary checkout={null} currency="AED" />);
    expect(container).toBeEmptyDOMElement();
    rerender(
      <StaffDiscountSummary
        checkout={readEmployeeCheckout({ ...quotedView, authorized: false, personnelNumber: "E02783" })}
        currency="AED"
      />,
    );
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText(/E02783/)).not.toBeInTheDocument();
  });
});
