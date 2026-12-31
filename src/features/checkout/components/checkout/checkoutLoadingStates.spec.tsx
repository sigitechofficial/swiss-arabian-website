import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { watchPixelForm } from "../../hooks/useInlinePaymobCard";
import { optionsNotKnownYet } from "../../utils/optionsNotKnownYet";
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

  it("Pay says the total is being updated, with the busy ring, while a bag change is priced (owner, 2026-12-23)", () => {
    render(
      <CheckoutPayment
        currency="AED"
        methods={[{ ...testPayment, providerCode: "paymob", methodCode: "paymob_card", displayName: "Card" }]}
        countryCode="AE"
        selectedId="m1"
        status="ready"
        submitting={false}
        updating
        errorMsg={null}
        onRetry={vi.fn()}
        onSelect={vi.fn()}
        canSubmit={false}
        amountPayable={1090}
        ctaLabel="Updating your total…"
      />,
    );
    const shown = screen.getAllByRole("button", { name: /updating your total/i });
    expect(shown).toHaveLength(1);
    expect(shown[0]).toHaveProperty("disabled", true);
    expect(shown[0].getAttribute("aria-busy")).toBe("true");
    expect(shown[0].querySelector('[data-testid="busy-ring"]')).not.toBeNull();
    expect(screen.queryByRole("button", { name: /1,090/ })).toBeNull();
  });

  it("options read as loading until the bag and its checkout are known, never as none (owner, 2026-12-23)", () => {
    expect((["idle", "loading"] as const).map(optionsNotKnownYet)).toEqual([true, true]);
    expect((["ready", "submitting", "error"] as const).map(optionsNotKnownYet)).toEqual([false, false, false]);
    render(
      <CheckoutPayment
        currency="AED"
        methods={[]}
        countryCode="AE"
        selectedId={null}
        status="idle"
        submitting={false}
        errorMsg={null}
        onRetry={vi.fn()}
        onSelect={vi.fn()}
        canSubmit={false}
        ctaLabel="Place order"
      />,
    );
    expect(screen.queryByText(/no payment options/i)).toBeNull();
    expect(screen.getAllByText(/loading payment options/i).length).toBeGreaterThan(0);
  });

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

  // 2026-12-31: Chrome starves a hidden frame, so on a busy computer the form "didn't load".
  it("draws the hidden frame see-through once, so the browser loads it, and it is still not ready", () => {
    class Sheet {
      css = "";
      replaceSync(css: string) {
        this.css = css;
      }
    }
    vi.stubGlobal("CSSStyleSheet", Sheet);
    vi.useFakeTimers();
    try {
      const host = document.createElement("div");
      document.body.append(host);
      const onReady = vi.fn();
      const frame = pixelDraw(host);
      const shadow = frame.getRootNode() as ShadowRoot;
      Object.defineProperty(shadow, "adoptedStyleSheets", { value: [], writable: true });
      const watcher = watchPixelForm(host, { onReady });
      vi.advanceTimersByTime(1_000);
      const sheets = shadow.adoptedStyleSheets as unknown as Sheet[];
      expect(sheets).toHaveLength(1);
      expect(sheets[0].css).toMatch(/display:block!important.*opacity:0!important.*pointer-events:none/);
      expect(frame.style.display).toBe("none");
      expect(onReady).not.toHaveBeenCalled();
      watcher.disconnect();
      host.remove();
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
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

  it("keeps the label with a turning ring, and is busy while the order is placed", () => {
    renderPayment(true);
    const button = document.getElementById("place-order")!;
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.querySelector("[data-testid='busy-ring']")).not.toBeNull();
    expect(button).toHaveTextContent("Place order");
    expect(screen.getByRole("status")).toHaveTextContent("Placing order");
  });

  it("shows no spinner before the shopper places the order", () => {
    renderPayment(false);
    const button = document.getElementById("place-order")!;
    expect(button.getAttribute("aria-busy")).toBeNull();
    expect(button.querySelector("[data-testid='busy-ring']")).toBeNull();
    expect(screen.getByText("Place order")).toBeTruthy();
  });
});
