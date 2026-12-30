import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadSapilMessages } from "@/brands/sapil/i18n/load";
import { SapilCopyProvider } from "@/brands/sapil/i18n/SapilCopy";
import { SapilOrderConfirmationPage } from "@/brands/sapil/pages/orders/SapilOrderConfirmationPage";
import { MarketTimeZoneProvider } from "@/lib/storefront/MarketTimeZoneProvider";
import { OrderConfirmationView } from "./OrderConfirmationView";

const api = vi.hoisted(() => ({ getOrder: vi.fn(), pollUntilPaymentSettles: vi.fn(), getActiveCart: vi.fn() }));
vi.mock("../api/orders.service", () => ({ getOrder: api.getOrder, pollUntilPaymentSettles: api.pollUntilPaymentSettles }));
vi.mock("@/features/cart/api/cart.service", () => ({ bagOpened: async () => {}, getActiveCart: api.getActiveCart }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/order-confirmation/o-1",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock("@/features/promotions/utils/promotionAnalytics", () => ({ trackPromotion: vi.fn() }));
vi.mock("@/features/loyalty/hooks/useOrderReward", () => ({ useOrderReward: () => null }));

function order(stopped: string | null, paymentStatus: string) {
  return {
    orderId: "o-1",
    orderNumber: "SP-1",
    paymentStatus,
    customerState: { progressStep: stopped ? null : 1, stopped, active: !stopped, payable: false, primaryAction: "VIEW" },
    customer: { isGuest: true, fullName: "Test Order", email: null },
    selectedPaymentMethod: { providerCode: "stripe", methodCode: "card", displayName: "Card", displayNames: {} },
    selectedDeliveryMethod: { partnerCode: "p", methodCode: "standard", displayName: "Standard", displayNames: {} },
    lines: [],
    addresses: [],
    totals: { subtotal: "10", discount: "0", shipping: "0", tax: "0", total: "10" },
    currency: "AED",
    createdAt: "2026-12-22T11:57:18.560Z",
  };
}

async function show(brand: "Swiss Arabian" | "Sapil", data: ReturnType<typeof order>) {
  api.getOrder.mockResolvedValue(data);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const messages = await loadSapilMessages("en");
  render(
    <QueryClientProvider client={client}>
      <MarketTimeZoneProvider timeZone="Asia/Dubai">
        {brand === "Sapil" ? (
          <SapilCopyProvider messages={messages}>
            <SapilOrderConfirmationPage orderId="o-1" />
          </SapilCopyProvider>
        ) : (
          <OrderConfirmationView orderId="o-1" />
        )}
      </MarketTimeZoneProvider>
    </QueryClientProvider>,
  );
  // The page's own heading, not "Loading your order…".
  return (await screen.findByRole("heading", { level: 1, name: (name) => !/loading/i.test(name) })).textContent;
}

describe.each(["Swiss Arabian", "Sapil"] as const)("%s: the confirmation page of an order that ended", (brand) => {
  beforeEach(() => {
    api.getActiveCart.mockResolvedValue(null);
    api.pollUntilPaymentSettles.mockReset();
  });

  it("says a paid order that was cancelled is being refunded, and offers its page", async () => {
    expect(await show(brand, order("REFUND_PENDING", "PAID"))).toBe("This order is being refunded.");
    expect(screen.queryByText(/confirmed|thank you/i)).toBeNull();
    expect(screen.getByRole("link", { name: /view full order/i })).toHaveAttribute("href", expect.stringContaining("/track/SP-1"));
  });

  it("does not wait for, or ask for, the payment of a cancelled unpaid order", async () => {
    expect(await show(brand, order("CANCELLED", "PENDING"))).toBe("This order was cancelled.");
    expect(api.pollUntilPaymentSettles).not.toHaveBeenCalled();
    expect(screen.queryByText(/pay now/i)).toBeNull();
  });

  it("still thanks for an order that stands", async () => {
    expect(await show(brand, order(null, "PAID"))).toMatch(/thank you, test/i);
    expect(screen.queryByRole("link", { name: /view full order/i })).toBeNull();
  });

  it("says the day it should arrive by, kept with the order; nothing when none was promised or it ended (ST-56)", async () => {
    const promised = { estimatedDeliveryAt: "2026-12-29T08:00:00.000Z" };
    await show(brand, { ...order(null, "PAID"), ...promised });
    expect(document.body.textContent).toMatch(/by [^.]*29 Dec/i);
    document.body.innerHTML = "";
    await show(brand, { ...order("REFUND_PENDING", "PAID"), ...promised });
    expect(document.body.textContent).not.toMatch(/29 Dec/);
    document.body.innerHTML = "";
    await show(brand, order(null, "PAID"));
    expect(document.body.textContent).not.toMatch(/arriving by|estimated delivery/i);
  });
});

describe("the confirmation page says what is true of the payment (UAE-G1484)", () => {
  const CASH = { providerCode: "cod", methodCode: "cash_on_delivery", displayName: "Cash on delivery", displayNames: {} };
  const GIFT = { providerCode: "platform_stored_value", methodCode: "stored_value", displayName: "Stored value", displayNames: {} };
  beforeEach(() => api.getActiveCart.mockResolvedValue(null));

  it.each([
    ["Swiss Arabian", CASH, "AUTHORIZED", {}, /^Pay .*10.* on delivery$/],
    ["Swiss Arabian", CASH, "AUTHORIZED", { giftCardApplied: "4", amountPayable: "6" }, /^Pay .*6.* on delivery$/],
    ["Swiss Arabian", CASH, "PAID", {}, /^Payment received$/],
    ["Swiss Arabian", GIFT, "PAID", { giftCardApplied: "10", amountPayable: "0" }, /^Paid by gift card$/],
    ["Sapil", CASH, "AUTHORIZED", { giftCardApplied: "4", amountPayable: "6" }, /^Have .*6.* ready for the courier/],
    ["Sapil", CASH, "PAID", {}, /^Paid .*10/],
    ["Sapil", GIFT, "PAID", { giftCardApplied: "10", amountPayable: "0" }, /^Paid by gift card$/],
  ] as const)("%s, %o %s %o", async (brand, method, status, totals, words) => {
    const placed = order(null, status);
    await show(brand, { ...placed, selectedPaymentMethod: { ...method }, totals: { ...placed.totals, ...totals } });
    expect(screen.getAllByText((_, node) => words.test(node?.textContent?.replace(/[\u2066-\u2069]/g, "") ?? "")).length).toBeGreaterThan(0);
    if (status === "AUTHORIZED") expect(screen.queryByText(/payment (confirmed|received|approved)|^paid/i, { ignore: "dt" })).toBeNull();
    expect(screen.queryByText(/stored value/i)).toBeNull();
  });
});
