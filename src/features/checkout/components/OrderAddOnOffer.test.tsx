import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadSapilMessages } from "@/brands/sapil/i18n/load";
import { SapilCopyProvider } from "@/brands/sapil/i18n/SapilCopy";
import { SapilOrderAddOnOffer } from "@/brands/sapil/components/orders/SapilOrderAddOnOffer";
import type { OrderResponse } from "../types/checkout";
import { OrderAddOnOffer } from "./OrderAddOnOffer";

const api = vi.hoisted(() => ({ offers: vi.fn(), add: vi.fn(), startPayment: vi.fn() }));
vi.mock("../api/orders.service", () => ({ getOrderAddOnOffers: api.offers, addOrderAddOn: api.add }));
vi.mock("../utils/startPayment", () => ({ startPayment: api.startPayment }));
vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => ({
  useProductDisplayPrice: (product: { price?: number | null; currency?: string | null } | null) =>
    product?.price != null ? { now: product.price, was: null, currency: product.currency ?? "AED", source: "list", pending: false } : null,
}));

const card = {
  productId: "p-1",
  slug: "musk",
  name: "Musk Mist",
  isSellable: true,
  priceSummary: { price: "45", currencyCode: "AED" },
  variants: [{ variantId: "v-1", sku: "SKU-1" }],
};

function order(method = { providerCode: "telr", methodCode: "card" }): OrderResponse {
  return {
    orderId: "o-1",
    orderNumber: "SA-100",
    currency: "AED",
    selectedPaymentMethod: { ...method, displayName: "Card", displayNames: {} },
  } as unknown as OrderResponse;
}

async function show(brand: "Swiss Arabian" | "Sapil", data: OrderResponse, enabled = true) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const messages = await loadSapilMessages("en");
  render(
    <QueryClientProvider client={client}>
      {brand === "Sapil" ? (
        <SapilCopyProvider messages={messages}>
          <SapilOrderAddOnOffer order={data} paymentText="Visa ending 4242" enabled={enabled} />
        </SapilCopyProvider>
      ) : (
        <OrderAddOnOffer order={data} paymentText="Visa ending 4242" enabled={enabled} />
      )}
    </QueryClientProvider>,
  );
}

describe.each(["Swiss Arabian", "Sapil"] as const)("%s: thank-you page offer (UAE-G1458)", (brand) => {
  beforeEach(() => {
    api.offers.mockReset();
    api.add.mockReset();
    api.startPayment.mockReset();
    api.offers.mockResolvedValue({
      open: true,
      reason: null,
      closesAt: new Date(Date.now() + 30 * 60_000).toISOString(),
      currency: "AED",
      products: [card],
    });
  });

  it("offers the products with the order's payment method and the time left", async () => {
    await show(brand, order());
    expect(await screen.findByRole("heading", { name: "Add to this order" })).toBeTruthy();
    expect(screen.getByText(/Musk Mist/i)).toBeTruthy();
    expect(screen.getByText(/Same address and payment: Visa ending 4242/)).toBeTruthy();
    expect(screen.getByText(/open for 30 more minutes/)).toBeTruthy();
  });

  it("asks first, then places the linked order and opens its payment with the order's method", async () => {
    api.add.mockResolvedValue({
      order: { orderId: "o-2", orderNumber: "SA-101" },
      payment: { paymentMethodId: "pm", zonePaymentMethodId: "zpm", providerCode: "telr" },
    });
    api.startPayment.mockResolvedValue({ kind: "redirect" });
    await show(brand, order());
    fireEvent.click(await screen.findByRole("button", { name: "Add to order" }));
    expect(api.add).not.toHaveBeenCalled();
    expect(screen.getByText("You pay for this item only, on the next page.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Confirm and pay" }));
    await waitFor(() => expect(api.startPayment).toHaveBeenCalled());
    expect(api.add).toHaveBeenCalledWith("o-1", expect.objectContaining({ productId: "p-1", quantity: 1 }));
    expect(api.startPayment.mock.calls[0][0]).toBe("o-2");
    expect(api.startPayment.mock.calls[0][2]).toEqual({ zonePaymentMethodId: "zpm", paymentMethodId: "pm", providerCode: "telr" });
  });

  it("says cash on delivery is paid at the door", async () => {
    await show(brand, order({ providerCode: "cod", methodCode: "cod" }));
    fireEvent.click(await screen.findByRole("button", { name: "Add to order" }));
    expect(screen.getByRole("button", { name: "Confirm" })).toBeTruthy();
  });

  it("shows nothing when the offer is closed, and asks nothing for an order not confirmed", async () => {
    api.offers.mockResolvedValue({ open: false, reason: "WINDOW_CLOSED", closesAt: null, products: [] });
    await show(brand, order());
    await waitFor(() => expect(api.offers).toHaveBeenCalled());
    expect(screen.queryByRole("heading", { name: "Add to this order" })).toBeNull();
    api.offers.mockClear();
    await show(brand, order(), false);
    expect(api.offers).not.toHaveBeenCalled();
  });

  it("says so when the offer closed in the meantime", async () => {
    const { ApiClientError } = await import("@/lib/api/apiError");
    api.add.mockRejectedValue(new ApiClientError(422, { code: "ORDER_ADD_ON_CLOSED", message: "closed" } as never));
    await show(brand, order());
    fireEvent.click(await screen.findByRole("button", { name: "Add to order" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm and pay" }));
    expect(await screen.findByText("This offer has just closed for this order.")).toBeTruthy();
    expect(api.startPayment).not.toHaveBeenCalled();
  });
});
