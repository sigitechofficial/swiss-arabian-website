import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bagLocked, lockBag, unlockBag, useBagLockScope } from "@/features/cart/utils/bagLock";
import { flagInlineCardIncomplete, inlineCardIncomplete } from "../utils/inlineCardState";
import { notePaymentStarted } from "../utils/paymentStarted";
import { PLACED_ORDER_READ_LIMIT_MS, type PaymobPixelOptions } from "../utils/paymobPixel";
import { paidAfterAll } from "../api/orders.service";
import { useInlinePaymobCard } from "./useInlinePaymobCard";
import { useStripeCardPayment } from "./useStripeCardPayment";
import { useStripeWalletPayment } from "./useStripeWalletPayment";

/** The bag is locked while a payment is being sent on this page, whichever form is paying. */
const poll = vi.hoisted(() => vi.fn());
vi.mock("../api/orders.service", () => ({
  notePaymentTry: vi.fn(),
  pollUntilPaymentSettles: poll,
  abandonPaymentStep: vi.fn(),
  paidAfterAll: vi.fn().mockResolvedValue(false),
}));
const finishPaidCheckout = vi.hoisted(() => vi.fn());
vi.mock("../utils/paymobThreeDs", async (original) => ({
  ...(await original<typeof import("../utils/paymobThreeDs")>()),
  finishPaidCheckout,
}));
vi.mock("../utils/paymobPixel", async (original) => ({
  ...(await original<typeof import("../utils/paymobPixel")>()),
  loadPaymobPixel: () => ({ promise: Promise.resolve(), cancel: () => undefined }),
}));
const confirm = vi.hoisted(() => vi.fn());
vi.mock("@stripe/react-stripe-js/checkout", () => {
  const checkout = { confirm, updatePhoneNumber: vi.fn(), updateBillingAddress: vi.fn(), runServerUpdate: vi.fn(), email: null };
  const state = { type: "success", checkout };
  return { useCheckoutElements: () => state };
});

const replace = vi.fn();
beforeEach(() => {
  notePaymentStarted("o-1");
  poll.mockReset();
  confirm.mockReset();
  replace.mockReset();
  finishPaidCheckout.mockReset();
  vi.stubGlobal("location", { ...window.location, replace });
});
afterEach(() => {
  (["placing", "card", "wallet"] as const).forEach(unlockBag);
  vi.unstubAllGlobals();
  delete window.Pixel;
  document.body.innerHTML = "";
});

describe("leaving the page that pays (owner, 2026-12-23)", () => {
  it("opens the bag, whatever the payment is doing: Pay, then the logo, then add to bag", () => {
    const { unmount } = renderHook(() => useBagLockScope());
    lockBag("card", { limitMs: 30_000 });
    lockBag("placing");
    expect(bagLocked()).toBe(true);
    unmount();
    expect(bagLocked()).toBe(false);
  });
});

describe("Paymob's card details before Pay (owner, 2026-12-23)", () => {
  it("are missing until Pixel says they are complete; asked to pay without them, the form says so", async () => {
    document.body.innerHTML = '<div id="pm"></div>';
    let options: PaymobPixelOptions | null = null;
    window.Pixel = class {
      constructor(given: PaymobPixelOptions) {
        options = given;
        const frame = document.createElement("iframe");
        document.getElementById("pm")?.appendChild(frame);
      }
    } as never;
    const { result, unmount } = renderHook(() =>
      useInlinePaymobCard({ orderId: null, clientSecret: "cs", publicKey: "pk", elementId: "pm", customStyle: {} }),
    );
    await waitFor(() => expect(options).not.toBeNull());
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(inlineCardIncomplete()).toBe(true);
    act(() => flagInlineCardIncomplete());
    expect(result.current.cardMissing).toBe(true);
    act(() => (options as unknown as PaymobPixelOptions).cardValidationChanged?.(true));
    expect(inlineCardIncomplete()).toBe(false);
    expect(result.current.cardMissing).toBe(false);
    unmount();
    expect(inlineCardIncomplete()).toBe(false);
  });
});

describe("Paymob's card form", () => {
  async function mounted(): Promise<PaymobPixelOptions> {
    document.body.innerHTML = '<div id="pm"></div>';
    let options: PaymobPixelOptions | null = null;
    window.Pixel = class {
      constructor(given: PaymobPixelOptions) {
        options = given;
      }
    } as never;
    ({ unmount: leaveForm } = renderHook(() =>
      useInlinePaymobCard({ orderId: "o-1", clientSecret: "cs", publicKey: "pk", elementId: "pm", customStyle: {} }),
    ));
    await waitFor(() => expect(options).not.toBeNull());
    return options as unknown as PaymobPixelOptions;
  }
  let leaveForm: () => void = () => undefined;
  // The checkout locks the bag as it asks the form to pay.
  const pressPay = () => {
    lockBag("card");
    window.dispatchEvent(new CustomEvent("sa-inline-pay", { detail: { orderId: "o-1" } }));
  };

  it("card details not complete: nothing is being paid, the bag opens again", async () => {
    await mounted();
    pressPay();
    expect(bagLocked()).toBe(false);
  });

  it("locked while the card is sent; a decline opens it", async () => {
    const pixel = await mounted();
    pixel.cardValidationChanged?.(true);
    pressPay();
    expect(bagLocked()).toBe(true);
    await pixel.beforePaymentComplete?.();
    poll.mockResolvedValue({ success: false, status: "FAILED" });
    await act(async () => pixel.afterPaymentComplete?.({}));
    expect(bagLocked()).toBe(false);
  });

  describe("reads the placed order before the card is sent", () => {
    const sent = vi.fn();
    beforeEach(() => {
      sent.mockClear();
      window.addEventListener("payFromOutside", sent);
    });
    afterEach(() => {
      window.removeEventListener("payFromOutside", sent);
      vi.useRealTimers();
    });
    const formReading = async (read: () => Promise<unknown>) => {
      const pixel = await mounted();
      const updateIntentionData = vi.fn(read);
      Object.assign(window.Pixel as object, { updateIntentionData });
      pixel.cardValidationChanged?.(true);
      vi.useFakeTimers();
      return updateIntentionData;
    };

    it("sends the card once the form has the order, and once for two presses", async () => {
      let answer: (value: unknown) => void = () => undefined;
      const read = await formReading(() => new Promise((resolve) => (answer = resolve)));
      pressPay();
      pressPay();
      await act(() => vi.advanceTimersByTimeAsync(1_000));
      expect(sent).not.toHaveBeenCalled();
      expect(bagLocked()).toBe(true);
      answer({});
      await act(() => vi.advanceTimersByTimeAsync(100));
      expect(read).toHaveBeenCalledTimes(1);
      expect(read).toHaveBeenCalledWith("pm");
      expect(sent).toHaveBeenCalledTimes(1);
      expect(bagLocked()).toBe(true);
    });

    it("sends the card all the same when the form cannot read it", async () => {
      await formReading(() => Promise.reject(new Error("offline")));
      pressPay();
      await act(() => vi.advanceTimersByTimeAsync(100));
      expect(sent).toHaveBeenCalledTimes(1);
    });

    it("sends the card all the same when Pixel throws", async () => {
      await formReading(() => {
        throw new Error("Pixel not initialized");
      });
      pressPay();
      await act(() => vi.advanceTimersByTimeAsync(100));
      expect(sent).toHaveBeenCalledTimes(1);
    });

    it("pays nothing when the shopper leaves the form meanwhile, and opens the bag", async () => {
      let answer: (value: unknown) => void = () => undefined;
      await formReading(() => new Promise((resolve) => (answer = resolve)));
      pressPay();
      leaveForm();
      answer({});
      await act(() => vi.advanceTimersByTimeAsync(100));
      expect(sent).not.toHaveBeenCalled();
      expect(bagLocked()).toBe(false);
    });

    it("waits no longer than the limit for an answer that never comes", async () => {
      await formReading(() => new Promise(() => undefined));
      pressPay();
      await act(() => vi.advanceTimersByTimeAsync(PLACED_ORDER_READ_LIMIT_MS + 100));
      expect(sent).toHaveBeenCalledTimes(1);
    });
  });

  it("no answer yet is not a failure, and a paid order leaves the page locked", async () => {
    const pixel = await mounted();
    pixel.cardValidationChanged?.(true);
    pressPay();
    poll.mockResolvedValueOnce({ success: false, status: "TIMEOUT" });
    await act(async () => pixel.afterPaymentComplete?.({}));
    expect(bagLocked()).toBe(true);
    poll.mockResolvedValueOnce({ success: true, status: "PAID" });
    await act(async () => pixel.afterPaymentComplete?.({}));
    expect(finishPaidCheckout).toHaveBeenCalledWith("o-1");
    expect(bagLocked()).toBe(true);
  });
});

const contact = { email: "a@b.co", name: "A B", phone: "+971501234567" };

describe("Stripe's card form", () => {
  it("locked while Stripe is asked; a refusal opens it, a payment leaves it locked", async () => {
    const { result } = renderHook(() => useStripeCardPayment({ orderId: "o-1", ...contact } as never));
    act(() => result.current.onChange({ complete: true }));
    let answer: (value: unknown) => void = () => undefined;
    confirm.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
    let paying: Promise<void> = Promise.resolve();
    act(() => void (paying = result.current.confirm()));
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
    expect(bagLocked()).toBe(true);
    await act(async () => {
      answer({ type: "error", error: { message: "declined" } });
      await paying;
    });
    expect(bagLocked()).toBe(false);

    confirm.mockResolvedValueOnce({ type: "success" });
    await act(() => result.current.confirm());
    expect(replace).toHaveBeenCalledTimes(1);
    expect(bagLocked()).toBe(true);
  });

  it("card details not complete: the bag stays open", async () => {
    const { result } = renderHook(() => useStripeCardPayment({ orderId: "o-1", ...contact } as never));
    await act(() => result.current.confirm());
    expect(confirm).not.toHaveBeenCalled();
    expect(bagLocked()).toBe(false);
  });
});

describe("Stripe's wallets", () => {
  it("locked while the wallet pays; a refusal opens it", async () => {
    const { result } = renderHook(() => useStripeWalletPayment({ orderId: "o-1", ...contact } as never));
    let during = false;
    confirm.mockImplementationOnce(async () => {
      during = bagLocked();
      return { type: "error", error: { message: "declined" } };
    });
    await act(() => result.current.pay({ paymentFailed: vi.fn() } as never));
    expect(during).toBe(true);
    expect(bagLocked()).toBe(false);
  });
});

describe("no payment of ours was started for the order (641)", () => {
  it("no form sends a card for it", async () => {
    const stripe = renderHook(() => useStripeCardPayment({ orderId: "never-started", ...contact } as never)).result;
    act(() => stripe.current.onChange({ complete: true }));
    await act(() => stripe.current.confirm());
    const wallet = renderHook(() => useStripeWalletPayment({ orderId: "never-started", ...contact } as never)).result;
    const paymentFailed = vi.fn();
    await act(() => wallet.current.pay({ paymentFailed } as never));
    expect(paymentFailed).toHaveBeenCalled();
    const pixelPays = vi.fn();
    window.addEventListener("payFromOutside", pixelPays);
    renderHook(() =>
      useInlinePaymobCard({ orderId: null, clientSecret: "cs", publicKey: null, elementId: "pm", customStyle: {} }),
    );
    window.dispatchEvent(new CustomEvent("sa-inline-pay", { detail: { orderId: "never-started" } }));
    window.removeEventListener("payFromOutside", pixelPays);
    expect(confirm).not.toHaveBeenCalled();
    expect(pixelPays).not.toHaveBeenCalled();
    expect(bagLocked()).toBe(false);
  });
});

describe("the line fails after the card was charged (643)", () => {
  it("the paid order's page opens instead of an error", async () => {
    vi.mocked(paidAfterAll).mockResolvedValueOnce(true);
    confirm.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const { result } = renderHook(() => useStripeCardPayment({ orderId: "o-1", ...contact } as never));
    act(() => result.current.onChange({ complete: true }));
    await act(() => result.current.confirm());
    expect(replace).toHaveBeenCalledWith(expect.stringContaining("/order-confirmation/o-1"));
    expect(result.current.error).toBeNull();
  });
});
