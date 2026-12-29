import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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

const TRANSFER = {
  amount: "10.00",
  currency: "AED",
  reference: "SP-1",
  lastDay: "2027-01-04",
  accountName: "Example Trading LLC",
  bankName: "Example Bank",
  iban: "GB82WEST12345698765432",
  accountNumber: null,
  swift: "EXMPGB2L",
  note: "Write only the order number.",
};

function order(bankTransfer: typeof TRANSFER | null) {
  return {
    orderId: "o-1",
    orderNumber: "SP-1",
    paymentStatus: "PENDING",
    bankTransfer,
    customerState: { progressStep: 0, stopped: null, active: false, payable: false, primaryAction: "VIEW", note: bankTransfer ? "AWAITING_TRANSFER" : null },
    customer: { isGuest: true, fullName: "Test Order", email: null },
    selectedPaymentMethod: { providerCode: "bank_transfer", methodCode: "bank_transfer", displayName: "Bank transfer", displayNames: {} },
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

describe.each(["Swiss Arabian", "Sapil"] as const)("%s: the thank-you page of an order that waits for a bank transfer (ST-22)", (brand) => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  beforeEach(() => {
    api.getActiveCart.mockResolvedValue(null);
    api.pollUntilPaymentSettles.mockReset();
    writeText.mockClear();
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  });

  it("shows where to send the money, how much and by when, and never says it is paid", async () => {
    await show(brand, order(TRANSFER));
    expect(screen.getByRole("heading", { name: "Pay by bank transfer" })).toBeInTheDocument();
    for (const value of ["Example Trading LLC", "Example Bank", "GB82 WEST 1234 5698 7654 32", "EXMPGB2L", "Write only the order number."]) {
      expect(screen.getByText(value)).toBeInTheDocument();
    }
    expect(screen.getAllByText(/4 January 2027|January 4, 2027/).length).toBeGreaterThan(0);
    // Sending the money is the next step: the details come before anything else to do.
    if (brand === "Sapil") expect(screen.queryByText("Packed with care")).toBeNull();
    else expect(screen.getByRole("link", { name: "Pay by bank transfer" })).toHaveAttribute("href", "#bank-transfer");
    // No account number was saved: no empty line for it.
    expect(screen.queryByText("Account number")).toBeNull();
    expect(screen.queryByText(/pay now|check again|^paid|order (is )?confirmed/i)).toBeNull();
    // "Confirmed" is only a step still to come.
    expect(screen.queryByText("Confirmed", { selector: '[aria-current="step"] *' })).toBeNull();
    // Staff confirm it days later: the page does not sit and wait for it.
    expect(api.pollUntilPaymentSettles).not.toHaveBeenCalled();
  });

  it("copies the order number, and has no copy buttons beside the bank details", async () => {
    await show(brand, order(TRANSFER));
    const copies = screen.getAllByRole("button", { name: /copy/i });
    expect(copies).toHaveLength(1);
    fireEvent.click(copies[0]!);
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("SP-1"));
  });

  it("shows no bank details when the server sends none", async () => {
    await show(brand, order(null));
    expect(screen.queryByText("Pay by bank transfer")).toBeNull();
  });
});
