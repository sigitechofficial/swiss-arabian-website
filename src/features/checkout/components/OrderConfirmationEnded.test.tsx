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
});
