import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError, CLIENT_ERROR_CODES } from "@/lib/api/apiError";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import type { CheckoutSessionResponse } from "../types/checkout";
import { notePaymentStarted } from "../utils/paymentStarted";
import { useCheckout } from "./useCheckout";
import { setInlineCardComplete, setInlineCardFormStatus } from "../utils/inlineCardState";

/**
 * The line fails while an order is placed or its payment starts (640, 641, 642): what the shopper reads is true, a second
 * press goes on where the first one stopped, and no card is sent without a payment of ours.
 */
const api = vi.hoisted(() => ({
  calls: [] as string[],
  session: null as unknown,
  method: { providerCode: "paymob", methodCode: "paymob_card" },
  placeOrder: vi.fn(),
  orderOfCheckout: vi.fn(),
  paidAfterAll: vi.fn(),
  startPayment: vi.fn(),
  returnToCheckout: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/providers/MarketProvider", () => ({
  useOptionalMarket: () => ({ catalogContext: { zoneCode: "UAE" } }),
}));
vi.mock("@/features/cart/api/cart.service", () => ({
  getActiveCart: vi.fn().mockRejectedValue(new Error("not needed")),
}));
vi.mock("../utils/returnToCheckout", async (original) => ({
  ...(await original<typeof import("../utils/returnToCheckout")>()),
  returnToCheckout: api.returnToCheckout,
}));
vi.mock("../utils/startPayment", async (original) => ({
  ...(await original<typeof import("../utils/startPayment")>()),
  startPayment: api.startPayment,
}));
vi.mock("../api/orders.service", async (original) => ({
  ...(await original<typeof import("../api/orders.service")>()),
  placeOrder: api.placeOrder,
  orderOfCheckout: api.orderOfCheckout,
  paidAfterAll: api.paidAfterAll,
}));
vi.mock("../utils/lostAnswer", async (original) => {
  const own = await original<typeof import("../utils/lostAnswer")>();
  return { ...own, orderPlacedAnyway: (id: string) => own.orderPlacedAnyway(id, [0, 0]) };
});
vi.mock("../api/checkout.service", () => {
  const answer = (name: string) => async () => {
    api.calls.push(name);
    return api.session;
  };
  return {
    cancelCheckout: vi.fn(),
    createCheckoutFromCart: answer("create"),
    getCheckoutSession: vi.fn().mockRejectedValue(new Error("none")),
    listDeliveryMethods: vi.fn(async () => [
      {
        zoneDeliveryMethodId: "zdm-1",
        deliveryMethodId: "dm-1",
        partnerCode: "iq",
        methodCode: "standard",
        displayName: "Standard",
        isDefault: true,
        estimatedFee: "0",
      },
    ]),
    listPaymentMethods: vi.fn(async () => [
      { zonePaymentMethodId: "zpm-1", paymentMethodId: "pm-1", displayName: "Pay", isDefault: true, ...api.method },
    ]),
    openInlineForm: vi.fn(),
    selectCheckoutMethods: vi.fn(async () => api.session),
    selectDeliveryMethod: vi.fn(async () => api.session),
    selectPaymentMethod: vi.fn(async () => api.session),
    setCheckoutAddress: answer("address"),
    setCheckoutAnswers: answer("answers"),
    validateCheckout: answer("validate"),
  };
});

const line: CartLine = {
  cartItemId: "line-1",
  variantId: "v-1",
  slug: "oud",
  title: "Oud",
  unitPrice: 100,
  currency: "AED",
  quantity: 1,
};

const session: CheckoutSessionResponse = {
  checkoutSessionId: "sess-1",
  status: "VALID",
  context: {
    zoneId: null,
    zoneCode: "UAE",
    legalEntityCode: "SA",
    salesChannelId: null,
    salesChannelCode: null,
    countryCode: "AE",
    currencyCode: "AED",
    languageCode: "en",
  },
  cartId: "cart-1",
  items: [{ cartItemId: "line-1", sku: "SKU", productId: null, variantId: null, quantity: "1", unitPriceEstimate: "100", lineSubtotalEstimate: "100" }],
  priceSnapshots: [],
  inventorySnapshots: [],
  selectedPaymentMethod: null,
  selectedDeliveryMethod: null,
  validationIssues: [],
  totalsEstimate: { subtotal: "100.00", discount: "0.00", shipping: "0.00", tax: "0.00", total: "100.00", amountPayable: "100.00" },
  currency: "AED",
  expiresAt: null,
  validation: { isValid: true, status: "VALID" },
};

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const values = {
  email: "shopper@example.com",
  shipping: {
    fullName: "Test Shopper",
    phone: "+971501234567",
    address1: "Street 1",
    address2: "",
    city: "Dubai",
    emirate: "Dubai",
    postalCode: "",
  },
  billingSameAsShipping: true,
};

const CARD = { providerCode: "paymob", methodCode: "paymob_card" };
const CASH = { providerCode: "cod", methodCode: "cash_on_delivery" };
const UNREACHABLE = "We couldn’t reach the shop. Check your connection and try again.";
const lineLost = () => new ApiClientError(500, { code: CLIENT_ERROR_CODES.unreachable });
const inlineStart = async (orderId: string) => {
  notePaymentStarted(orderId);
  return { kind: "inline", inline: { provider: "paymob", clientSecret: "secret-1", publicKey: "pk" } };
};
const replace = vi.fn();
let cardsSent: string[] = [];
const onCard = (event: Event) => cardsSent.push((event as CustomEvent<{ orderId: string }>).detail.orderId);
const confirmations = () => replace.mock.calls.map(([href]) => String(href)).filter((href) => href.includes("/order-confirmation/"));

async function checkoutWith(method: typeof CARD) {
  api.method = method;
  const { result } = renderHook(() => useCheckout(), { wrapper });
  await waitFor(() => expect(result.current.selectedPaymentId).toBe("zpm-1"));
  api.calls = [];
  const press = (given: unknown = values) =>
    act(async () => {
      await result.current.submitCheckout(given as never);
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
  return { result, press };
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  replace.mockReset();
  cardsSent = [];
  api.session = session;
  api.orderOfCheckout.mockResolvedValue(null);
  api.paidAfterAll.mockReset().mockResolvedValue(false);
  api.startPayment.mockReset().mockImplementation(inlineStart);
  api.placeOrder.mockReset();
  useCartStore.setState({ cartId: "cart-1", lines: [line] });
  setInlineCardComplete(true);
  setInlineCardFormStatus("ready");
  window.addEventListener("sa-inline-pay", onCard);
  vi.stubGlobal("location", { ...window.location, replace, assign: vi.fn() });
});
afterEach(() => {
  window.removeEventListener("sa-inline-pay", onCard);
  vi.unstubAllGlobals();
});

describe("cash (640)", () => {
  it("placed with the order: its confirmation opens, no second request", async () => {
    api.placeOrder.mockResolvedValue({ orderId: "cash-1", created: true, paymentStatus: "AUTHORIZED" });
    const { press } = await checkoutWith(CASH);
    await press();
    expect(confirmations()).toEqual([expect.stringContaining("cash-1")]);
    expect(api.startPayment).not.toHaveBeenCalled();
  });

  it("with a server from before: the confirmation waits for the start, and never opens without it", async () => {
    api.placeOrder.mockResolvedValue({ orderId: "cash-2", created: true, paymentStatus: "PENDING" });
    api.startPayment.mockRejectedValueOnce(lineLost()).mockResolvedValueOnce({ kind: "confirmation" });
    const { result, press } = await checkoutWith(CASH);
    await press();
    expect(confirmations()).toEqual([]);
    expect(result.current.errorMsg).toBe(UNREACHABLE);
    await press();
    expect(api.startPayment).toHaveBeenCalledTimes(2);
    expect(api.placeOrder).toHaveBeenCalledTimes(1);
    expect(confirmations()).toEqual([expect.stringContaining("cash-2")]);
  });
});

describe("the start worked and only its answer was lost", () => {
  it("the paid order's confirmation opens at once", async () => {
    api.placeOrder.mockResolvedValue({ orderId: "done-1", created: true, paymentStatus: "PENDING" });
    api.startPayment.mockRejectedValueOnce(lineLost());
    api.paidAfterAll.mockResolvedValueOnce(true);
    const { result, press } = await checkoutWith(CASH);
    await press();
    expect(confirmations()).toEqual([expect.stringContaining("done-1")]);
    expect(result.current.errorMsg).toBeNull();
  });

  it("or at the next press, when starting it again is refused because it is paid", async () => {
    api.placeOrder.mockResolvedValue({ orderId: "done-2", created: true, paymentStatus: "PENDING" });
    api.startPayment
      .mockRejectedValueOnce(lineLost())
      .mockRejectedValueOnce(new ApiClientError(400, { code: "ORDER_NOT_PAYABLE", message: "No" }));
    api.paidAfterAll.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const { press } = await checkoutWith(CASH);
    await press();
    expect(confirmations()).toEqual([]);
    await press();
    expect(confirmations()).toEqual([expect.stringContaining("done-2")]);
  });
});

describe("a card (641)", () => {
  it("whose payment start was lost: the next press starts it first, then the card is sent", async () => {
    api.placeOrder.mockResolvedValue({ orderId: "card-1", created: true, paymentStatus: "PENDING" });
    api.startPayment.mockRejectedValueOnce(lineLost());
    const { result, press } = await checkoutWith(CARD);
    await press();
    expect(cardsSent).toEqual([]);
    expect(result.current.errorMsg).toBe(UNREACHABLE);
    await press();
    expect(api.startPayment).toHaveBeenCalledTimes(2);
    expect(api.placeOrder).toHaveBeenCalledTimes(1);
    expect(cardsSent).toEqual(["card-1"]);
  });

  it("whose payment was started is sent again without a second start (a declined card)", async () => {
    api.placeOrder.mockResolvedValue({ orderId: "card-2", created: true, paymentStatus: "PENDING" });
    const { press } = await checkoutWith(CARD);
    await press();
    await press();
    expect(api.startPayment).toHaveBeenCalledTimes(1);
    expect(cardsSent).toEqual(["card-2", "card-2"]);
  });
});

describe("the answer to place order is lost (642)", () => {
  it("the page asks for the order by itself and goes on", async () => {
    api.placeOrder.mockRejectedValue(lineLost());
    api.orderOfCheckout.mockResolvedValueOnce(null).mockResolvedValueOnce({ orderId: "lost-1", paymentStatus: "AUTHORIZED" });
    const { result, press } = await checkoutWith(CASH);
    await press();
    expect(confirmations()).toEqual([expect.stringContaining("lost-1")]);
    expect(result.current.errorMsg).toBeNull();
  });

  it("the next press asks before it saves anything, and takes the order that is there", async () => {
    api.placeOrder.mockRejectedValue(lineLost());
    const { result, press } = await checkoutWith(CASH);
    await press();
    expect(result.current.errorMsg).toBe(UNREACHABLE);
    api.calls = [];
    api.orderOfCheckout.mockResolvedValue({ orderId: "lost-2", paymentStatus: "AUTHORIZED" });
    await press();
    expect(api.calls).toEqual([]);
    expect(api.placeOrder).toHaveBeenCalledTimes(1);
    expect(confirmations()).toEqual([expect.stringContaining("lost-2")]);
  });

  it("never placed: the next press places it", async () => {
    api.placeOrder.mockRejectedValueOnce(lineLost()).mockResolvedValueOnce({ orderId: "new-1", paymentStatus: "AUTHORIZED" });
    const { press } = await checkoutWith(CASH);
    await press();
    await press();
    expect(api.placeOrder).toHaveBeenCalledTimes(2);
    expect(confirmations()).toEqual([expect.stringContaining("new-1")]);
  });

  it("changed details: the order that is there is given back, and a new one is placed with them", async () => {
    api.placeOrder.mockRejectedValueOnce(lineLost()).mockResolvedValueOnce({ orderId: "new-2", paymentStatus: "PENDING" });
    const { press } = await checkoutWith(CARD);
    await press();
    api.orderOfCheckout.mockResolvedValue({ orderId: "lost-3", paymentStatus: "PENDING" });
    api.returnToCheckout.mockResolvedValue({ kind: "checkout" });
    await press({ ...values, email: "other@example.com" });
    expect(api.returnToCheckout).toHaveBeenCalledWith("lost-3", { provider: null });
    expect(api.placeOrder).toHaveBeenCalledTimes(2);
    expect(cardsSent).toEqual(["new-2"]);
  });

  it("a refusal of the server is no lost answer: nothing is asked", async () => {
    api.placeOrder.mockRejectedValue(new ApiClientError(422, { code: "STOREFRONT_CHECKOUT_VALIDATION_FAILED", message: "No" }));
    const { press } = await checkoutWith(CASH);
    await press();
    expect(api.orderOfCheckout).not.toHaveBeenCalled();
  });
});
