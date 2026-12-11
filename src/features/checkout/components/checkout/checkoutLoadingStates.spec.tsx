import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PIXEL_READY_LIMIT_MS, watchPixelForm } from "../../hooks/useInlinePaymobCard";
import { CheckoutPayment } from "./CheckoutPayment";

vi.mock("@/features/site-pages/hooks/usePolicyLinks", () => ({
  usePolicyLinks: () => ({}),
}));

const testPayment = {
  zonePaymentMethodId: "m1",
  paymentMethodId: "p1",
  providerCode: "smoke_payment",
  methodCode: "test_pay",
  displayName: "Test Payment (dev only)",
  isDefault: true,
};

function renderPayment(submitting: boolean) {
  render(
    <CheckoutPayment
      currency="AED"
      methods={[testPayment]}
      countryCode="AE"
      selectedId="m1"
      status="ready"
      submitting={submitting}
      errorMsg={null}
      onRetry={vi.fn()}
      onSelect={vi.fn()}
      canSubmit={!submitting}
      ctaLabel="Place order"
    />,
  );
}

/**
 * Reported by the user (2026-12-10). C104: the card fields' space stayed empty while Paymob's
 * script and card frame loaded. C105: "Placing order…" showed no sign of progress. QA-72: the
 * button keeps its label with a moving sweep; "Placing order" is the screen-reader status.
 */
describe("checkout loading states", () => {
  afterEach(cleanup);

  it("knows when Paymob's card form has loaded (its frame's load)", () => {
    const host = document.createElement("div");
    const onReady = vi.fn();
    const observer = watchPixelForm(host, onReady);
    const frame = document.createElement("iframe");
    host.appendChild(frame);
    return Promise.resolve().then(() => {
      expect(onReady).not.toHaveBeenCalled();
      frame.dispatchEvent(new Event("load"));
      expect(onReady).toHaveBeenCalledTimes(1);
      observer.disconnect();
    });
  });

  // Live on Azure dev (2026-12-11): Pixel 1.2.10 draws its frame inside an open shadow root, so
  // the light-DOM check never saw it and the card fields stayed hidden behind the placeholder.
  it("finds Paymob's frame inside the shadow root Pixel draws in", () => {
    vi.useFakeTimers();
    try {
      const host = document.createElement("div");
      const onReady = vi.fn();
      const watcher = watchPixelForm(host, onReady);
      const root = document.createElement("div");
      host.appendChild(root);
      const frame = document.createElement("iframe");
      root.attachShadow({ mode: "open" }).appendChild(frame);
      vi.advanceTimersByTime(250);
      expect(onReady).not.toHaveBeenCalled();
      frame.dispatchEvent(new Event("load"));
      expect(onReady).toHaveBeenCalledTimes(1);
      watcher.disconnect();
    } finally {
      vi.useRealTimers();
    }
  });

  it("never keeps the real card form hidden past the time limit", () => {
    vi.useFakeTimers();
    try {
      const host = document.createElement("div");
      const onReady = vi.fn();
      watchPixelForm(host, onReady);
      vi.advanceTimersByTime(PIXEL_READY_LIMIT_MS);
      expect(onReady).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the label, sweeps and is busy while the order is placed", () => {
    renderPayment(true);
    const button = document.getElementById("place-order")!;
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.querySelector("[data-testid='busy-sweep']")).not.toBeNull();
    expect(button).toHaveTextContent("Place order");
    expect(screen.getByRole("status")).toHaveTextContent("Placing order");
  });

  it("shows no spinner before the shopper places the order", () => {
    renderPayment(false);
    const button = document.getElementById("place-order")!;
    expect(button.getAttribute("aria-busy")).toBeNull();
    expect(button.querySelector("[data-testid='busy-sweep']")).toBeNull();
    expect(screen.getByText("Place order")).toBeTruthy();
  });
});
