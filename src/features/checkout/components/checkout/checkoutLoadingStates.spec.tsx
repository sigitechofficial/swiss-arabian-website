import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { watchPixelForm } from "../../hooks/useInlinePaymobCard";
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

  /**
   * Pixel 1.2.10 as read from its source: inside an open shadow root it draws its own grey bars and
   * the card frame with `display: none`, and shows the frame only once the frame posts
   * `isIframeLoaded` (owner, Azure dev 2026-12-18: the frame's load event and an 8 s timer were
   * taken as "ready", our placeholder went, and Pixel's bars stayed for good with nothing said).
   */
  function pixelDraw(host: HTMLElement) {
    const root = document.createElement("div");
    host.appendChild(root);
    const shadow = root.attachShadow({ mode: "open" });
    const frame = document.createElement("iframe");
    frame.style.display = "none";
    shadow.appendChild(frame);
    return frame;
  }

  it("is not ready on the hidden frame's load, nor after any time: only when Pixel shows the frame", () => {
    vi.useFakeTimers();
    try {
      const host = document.createElement("div");
      document.body.append(host);
      const onReady = vi.fn();
      const watcher = watchPixelForm(host, { onReady });
      const frame = pixelDraw(host);
      frame.dispatchEvent(new Event("load"));
      vi.advanceTimersByTime(60_000);
      expect(onReady).not.toHaveBeenCalled();

      frame.style.display = "block";
      vi.advanceTimersByTime(250);
      expect(onReady).toHaveBeenCalledTimes(1);
      watcher.disconnect();
      host.remove();
    } finally {
      vi.useRealTimers();
    }
  });

  it("ends with onError when Pixel's own request was refused (its error box), never ready", () => {
    vi.useFakeTimers();
    try {
      const host = document.createElement("div");
      document.body.append(host);
      const onReady = vi.fn();
      const onError = vi.fn();
      let refused: string | null = null;
      watchPixelForm(host, { onReady, onError, error: () => refused });
      pixelDraw(host);
      vi.advanceTimersByTime(250);
      refused = "Something went wrong while retrieving payment data.";
      vi.advanceTimersByTime(250);
      expect(onError).toHaveBeenCalledWith(refused);
      expect(onReady).not.toHaveBeenCalled();
      host.remove();
    } finally {
      vi.useRealTimers();
    }
  });

  it("is ready when a form is drawn without a frame", () => {
    vi.useFakeTimers();
    try {
      const host = document.createElement("div");
      document.body.append(host);
      const onReady = vi.fn();
      watchPixelForm(host, { onReady });
      host.append(document.createElement("input"));
      vi.advanceTimersByTime(250);
      expect(onReady).toHaveBeenCalledTimes(1);
      host.remove();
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
