import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadSapilMessages } from "../../i18n/load";
import { SapilCopyProvider } from "../../i18n/SapilCopy";

const state = vi.hoisted(() => ({
  push: null as null | ((href: string) => void),
  returnToCheckout: null as null | ((orderId: string, opts: { declined?: boolean; provider?: string }) => Promise<{ kind: string }>),
  params: new URLSearchParams(),
  path: "/checkout/payment/cancel",
  stored: null as string | null,
  settlement: null as null | { kind: string; status?: string },
  settledFor: undefined as string | null | undefined,
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => state.params,
  usePathname: () => state.path,
  useRouter: () => ({ push: (href: string) => state.push?.(href), replace: vi.fn() }),
}));
vi.mock("@/features/checkout/utils/returnToCheckout", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/checkout/utils/returnToCheckout")>()),
  returnToCheckout: (orderId: string, opts: { declined?: boolean; provider?: string }) => state.returnToCheckout!(orderId, opts),
}));
vi.mock("@/hooks/useHydrated", () => ({ useHydrated: () => true }));
vi.mock("@/features/checkout/hooks/usePaymentReturn", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/checkout/hooks/usePaymentReturn")>()),
  storedOrderIdIf: () => state.stored,
  useSettlePayment: (orderId: string | null) => {
    state.settledFor = orderId;
    return state.settlement;
  },
}));
vi.mock("@/features/checkout/utils/checkoutSession", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/checkout/utils/checkoutSession")>()),
  getStoredOrderNumber: () => "SP-1001",
}));

import { SapilAmwalReturn, SapilPaymentCancel, SapilPaymentSuccess, SapilTabbyReturn, SapilTamaraReturn, SapilTelrReturn } from "./SapilPaymentScreens";

async function renderIn(locale: "en" | "ar", ui: React.ReactNode) {
  state.path = locale === "ar" ? "/ar/checkout/payment/cancel" : "/checkout/payment/cancel";
  const messages = await loadSapilMessages(locale);
  return render(<SapilCopyProvider messages={messages}>{ui}</SapilCopyProvider>);
}

beforeEach(() => {
  state.params = new URLSearchParams();
  state.stored = null;
  state.settlement = null;
});

describe("Sapil payment screens", () => {
  it("cancel: keeps the order, offers a retry, shows the gateway error in Sapil wording", async () => {
    state.stored = "order-1";
    state.params = new URLSearchParams("reason=gateway");
    await renderIn("en", <SapilPaymentCancel />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Your order is saved.");
    expect(screen.getByText(/Order SP-1001 is waiting for payment/)).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toMatch(/Card payment couldn’t be started/);
    expect(screen.getByRole("button", { name: "Retry payment" })).toBeTruthy();
  });

  it.each([
    ["en", "A payment may still be going through.", "Check order status", "Cancel payment, back to bag"],
    ["ar", "قد تكون عملية الدفع ما زالت جارية.", "تحقق من حالة الطلب", "إلغاء الدفع والعودة إلى الحقيبة"],
  ] as const)("a payment that may still go through (%s): nothing is cancelled until the shopper says so", async (locale, title, check, cancel) => {
    state.params = new URLSearchParams("orderId=order-1&state=open");
    const calls: string[] = [];
    state.returnToCheckout = async (orderId) => {
      calls.push(orderId);
      return { kind: "checkout" };
    };
    await renderIn(locale, <SapilPaymentCancel />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(title);
    expect(screen.getByRole("link", { name: check }).getAttribute("href")).toContain("/order-confirmation/order-1?verify=1");
    expect(calls).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: cancel }));
    await waitFor(() => expect(calls).toEqual(["order-1"]));
  });

  it("cancel without an order sends the shopper back to the bag, in Arabic", async () => {
    await renderIn("ar", <SapilPaymentCancel />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("انتهت جلسة الدفع هذه.");
    expect(screen.getByRole("link", { name: "العودة إلى الحقيبة" })).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/[A-Za-z]{4,}/);
  });

  it("success: declined payment offers another try", async () => {
    state.stored = "order-1";
    state.settlement = { kind: "failed", status: "DECLINED" };
    await renderIn("en", <SapilPaymentSuccess />);
    expect(screen.getByText("Payment declined")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Try again" }).getAttribute("href")).toContain("/checkout/payment/cancel?orderId=order-1&retry=1");
  });

  it.each(["DECLINED", "FAILED"])("telr %s: Try again opens the payment, or the shopper picks another method", async (status) => {
    state.stored = "order-1";
    state.settlement = { kind: "failed", status };
    const pushed: string[] = [];
    state.push = (href) => pushed.push(href);
    const calls: Array<[string, { declined?: boolean; provider?: string }]> = [];
    state.returnToCheckout = async (orderId, opts) => {
      calls.push([orderId, opts]);
      return { kind: "checkout" };
    };
    await renderIn("en", <SapilTelrReturn />);
    expect(screen.getByRole("link", { name: "Try again" }).getAttribute("href")).toContain("/checkout/payment/cancel?orderId=order-1&retry=1");
    fireEvent.click(screen.getByRole("button", { name: "Choose another payment method" }));
    await waitFor(() => expect(pushed).toEqual(["/checkout"]));
    expect(calls).toEqual([["order-1", { declined: false, provider: null }]]);
  });

  it("cancel after Try again: says the payment is opening, with no second button to press", async () => {
    state.stored = "order-1";
    state.params = new URLSearchParams("orderId=order-1&retry=1");
    await renderIn("en", <SapilPaymentCancel />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Opening payment…");
    expect(screen.queryByRole("button", { name: "Retry payment" })).toBeNull();
  });

  it("tabby: a refusal shows Tabby's required wording", async () => {
    state.params = new URLSearchParams("result=cancel");
    state.stored = "order-1";
    state.settlement = { kind: "failed", status: "CANCELLED" };
    await renderIn("en", <SapilTabbyReturn />);
    expect(screen.getByRole("alert").textContent).toMatch(/You aborted the payment/);
  });

  it("tabby cancelled: back to checkout with the bag, Tabby still offered (Tabby QA)", async () => {
    state.params = new URLSearchParams("result=cancel");
    state.stored = "order-1";
    state.settlement = { kind: "failed", status: "CANCELLED" };
    const pushed: string[] = [];
    state.push = (href) => pushed.push(href);
    const calls: Array<[string, { declined?: boolean; provider?: string }]> = [];
    state.returnToCheckout = async (orderId, opts) => {
      calls.push([orderId, opts]);
      return { kind: "checkout" };
    };
    await renderIn("en", <SapilTabbyReturn />);
    fireEvent.click(screen.getByRole("button", { name: "Back to checkout" }));
    await waitFor(() => expect(pushed).toEqual(["/checkout"]));
    expect(calls).toEqual([["order-1", { declined: false, provider: "tabby" }]]);
  });

  it("tabby declined: the bag comes back without Tabby; an open payment keeps the order", async () => {
    state.params = new URLSearchParams("result=failure");
    state.stored = "order-1";
    state.settlement = { kind: "failed", status: "FAILED" };
    const calls: Array<[string, { declined?: boolean; provider?: string }]> = [];
    state.returnToCheckout = async (orderId, opts) => {
      calls.push([orderId, opts]);
      return { kind: "kept" };
    };
    await renderIn("en", <SapilTabbyReturn />);
    expect(screen.getAllByRole("alert")[0]!.textContent).toMatch(/Tabby is unable to approve/);
    fireEvent.click(screen.getByRole("button", { name: "Choose another payment method" }));
    await waitFor(() => expect(screen.getByText(/still being processed/)).toBeTruthy());
    expect(calls).toEqual([["order-1", { declined: true, provider: "tabby" }]]);
  });
  it("tamara cancelled: back to checkout with the bag, Tamara still offered", async () => {
    state.params = new URLSearchParams("result=cancel");
    state.stored = "order-1";
    state.settlement = { kind: "failed", status: "CANCELLED" };
    const pushed: string[] = [];
    state.push = (href) => pushed.push(href);
    const calls: Array<[string, { declined?: boolean; provider?: string }]> = [];
    state.returnToCheckout = async (orderId, opts) => {
      calls.push([orderId, opts]);
      return { kind: "checkout" };
    };
    await renderIn("en", <SapilTamaraReturn />);
    fireEvent.click(screen.getByRole("button", { name: "Back to checkout" }));
    await waitFor(() => expect(pushed).toEqual(["/checkout"]));
    expect(calls).toEqual([["order-1", { declined: false, provider: "tamara" }]]);
  });

  it("tamara declined: the bag comes back without Tamara", async () => {
    state.params = new URLSearchParams("result=failure");
    state.stored = "order-1";
    state.settlement = { kind: "failed", status: "FAILED" };
    const calls: Array<[string, { declined?: boolean; provider?: string }]> = [];
    state.returnToCheckout = async (orderId, opts) => {
      calls.push([orderId, opts]);
      return { kind: "kept" };
    };
    await renderIn("en", <SapilTamaraReturn />);
    expect(screen.getAllByRole("alert")[0]!.textContent).toMatch(/Tamara could not approve/);
    fireEvent.click(screen.getByRole("button", { name: "Choose another payment method" }));
    await waitFor(() => expect(screen.getByText(/still being processed/)).toBeTruthy());
    expect(calls).toEqual([["order-1", { declined: true, provider: "tamara" }]]);
  });

  it("telr: with another order placed in a second tab, the order named in the link is checked", async () => {
    state.params = new URLSearchParams("orderId=11111111-1111-4111-8111-111111111111&paymentTransactionId=tx&result=authorised");
    state.stored = "22222222-2222-4222-8222-222222222222";
    state.settlement = { kind: "paid" };
    await renderIn("en", <SapilTelrReturn />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Payment confirmed…");
    expect(state.settledFor).toBe("11111111-1111-4111-8111-111111111111");
  });

  it("telr: a payment taken on an order the second tab released never offers another try", async () => {
    state.params = new URLSearchParams("orderId=11111111-1111-4111-8111-111111111111&result=authorised");
    state.stored = "22222222-2222-4222-8222-222222222222";
    state.settlement = { kind: "failed", status: "CANCELLED" };
    await renderIn("en", <SapilTelrReturn />);
    expect(screen.queryByRole("link", { name: "Try again" })).toBeNull();
    expect(screen.getByRole("link", { name: "Check order status" }).getAttribute("href")).toContain(
      "/order-confirmation/11111111-1111-4111-8111-111111111111?verify=1",
    );
  });

  it("amwal: the order named in the link is checked, never Amwal's own id", async () => {
    state.params = new URLSearchParams("orderId=11111111-1111-4111-8111-111111111111&transaction_id=amwal-tx");
    state.stored = "order-older";
    state.settlement = { kind: "paid" };
    await renderIn("en", <SapilAmwalReturn />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Payment confirmed…");
    expect(state.settledFor).toBe("11111111-1111-4111-8111-111111111111");
  });

  it("amwal not paid: Sapil wording, back to checkout with Amwal still offered", async () => {
    state.stored = "order-1";
    state.settlement = { kind: "failed", status: "FAILED" };
    const pushed: string[] = [];
    state.push = (href) => pushed.push(href);
    const calls: Array<[string, { declined?: boolean; provider?: string }]> = [];
    state.returnToCheckout = async (orderId, opts) => {
      calls.push([orderId, opts]);
      return { kind: "checkout" };
    };
    await renderIn("en", <SapilAmwalReturn />);
    expect(screen.getByText(/saved but not paid/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Choose another payment method" }));
    await waitFor(() => expect(pushed).toEqual(["/checkout"]));
    expect(calls).toHaveLength(1);
    expect(calls[0]![0]).toBe("order-1");
    expect(calls[0]![1].declined).toBe(false);
  });

  it("amwal still confirming: order status first, checkout as the way back", async () => {
    state.stored = "order-1";
    state.settlement = { kind: "timeout" };
    await renderIn("en", <SapilAmwalReturn />);
    expect(screen.getByText(/If you closed the payment page/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Check order status" }).getAttribute("href")).toContain("/order-confirmation/order-1?verify=1");
    expect(screen.getByRole("button", { name: "Back to checkout" })).toBeTruthy();
  });

  it("amwal without an order: says it could not find one", async () => {
    await renderIn("en", <SapilAmwalReturn />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("We couldn’t find your order.");
  });
});
