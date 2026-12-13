import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearDeviceOrderData,
  DEVICE_ORDER_KEEP_MS,
  getStoredOrderId,
  storeOrderId,
} from "@/features/checkout/utils/checkoutSession";
import { readTrackingProof, storeTrackingProof } from "./trackingProof";

afterEach(() => {
  vi.useRealTimers();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe("tracking proof on this device (UAE-G716)", () => {
  it("keeps a typed email or phone in this tab only, never in local storage", () => {
    storeTrackingProof("sa-ae-1001", { contact: "sara@example.com" });
    expect(readTrackingProof("SA-AE-1001")).toEqual({ contact: "sara@example.com" });
    expect(JSON.stringify({ ...window.localStorage })).not.toContain("sara@example.com");
  });

  it("keeps the email link for the order, and it wins over a typed contact", () => {
    storeTrackingProof("SA-AE-1001", { contact: "sara@example.com" });
    storeTrackingProof("SA-AE-1001", { link: "order-1.sig" });
    expect(readTrackingProof("SA-AE-1001")).toEqual({ link: "order-1.sig" });
    expect(readTrackingProof("SA-AE-1002")).toBeNull();
  });

  it("a token stored by an older build (kept with no time) no longer opens the order (D148)", () => {
    window.localStorage.setItem("sa_order_token_SA-AE-1001", "tok");
    window.localStorage.setItem("sa_order_proof_SA-AE-1001", JSON.stringify({ orderAccessToken: "tok" }));
    expect(readTrackingProof("SA-AE-1001")).toBeNull();
  });
});

describe("a placed order's keys on this device (D148)", () => {
  it("the order access token opens the order for a day, then is gone", () => {
    vi.useFakeTimers();
    storeTrackingProof("SA-AE-1001", { orderAccessToken: "tok" });
    storeOrderId("order-1");
    vi.advanceTimersByTime(DEVICE_ORDER_KEEP_MS - 1000);
    expect(readTrackingProof("SA-AE-1001")).toEqual({ orderAccessToken: "tok" });
    expect(getStoredOrderId()).toBe("order-1");
    vi.advanceTimersByTime(2000);
    expect(readTrackingProof("SA-AE-1001")).toBeNull();
    expect(getStoredOrderId()).toBeNull();
    expect(window.localStorage.getItem("sa_order_proof_SA-AE-1001")).toBeNull();
  });

  it("sign-in and sign-out leave nothing that points at a checkout or an order", () => {
    storeTrackingProof("SA-AE-1001", { orderAccessToken: "tok" });
    storeTrackingProof("SA-AE-1002", { contact: "sara@example.com" });
    window.localStorage.setItem("sa_order_token_SA-AE-0999", "old");
    window.sessionStorage.setItem("sa_checkout_session_id", "cs-1");
    storeOrderId("order-1");
    window.localStorage.setItem("sa-cart-v2", "bag");
    clearDeviceOrderData();
    expect(readTrackingProof("SA-AE-1001")).toBeNull();
    expect(readTrackingProof("SA-AE-1002")).toBeNull();
    expect(window.localStorage.getItem("sa_order_token_SA-AE-0999")).toBeNull();
    expect(window.sessionStorage.getItem("sa_checkout_session_id")).toBeNull();
    expect(getStoredOrderId()).toBeNull();
    expect(window.localStorage.getItem("sa-cart-v2")).toBe("bag");
  });
});
