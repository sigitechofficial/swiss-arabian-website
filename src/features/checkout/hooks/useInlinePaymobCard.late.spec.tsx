import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inlineCardFormStatus } from "../utils/inlineCardState";

// The script arrives only when the test says so (a slow download, D217).
let arrive: () => void = () => undefined;
vi.mock("../utils/paymobPixel", async (original) => ({
  ...(await original<typeof import("../utils/paymobPixel")>()),
  loadPaymobPixel: () => ({
    promise: new Promise<void>((resolve) => {
      arrive = resolve;
    }),
    cancel: () => undefined,
  }),
  resetPaymobPixel: () => undefined,
}));

import { CARD_FORM_LIMIT_MS, useInlinePaymobCard } from "./useInlinePaymobCard";

/** Pixel stand-in: draws its card fields into the host, as the real one does. */
let pixelOptions: Record<string, unknown> | null = null;
class FakePixel {
  constructor(options: { elementId: string } & Record<string, unknown>) {
    pixelOptions = options;
    document.getElementById(options.elementId)?.append(document.createElement("input"));
  }
}

const props = {
  orderId: null,
  clientSecret: "secret",
  publicKey: "pk",
  elementId: "late-host",
  customStyle: {},
};

describe("Paymob card form whose script arrives after the limit (D217)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    const host = document.createElement("div");
    host.id = props.elementId;
    document.body.append(host);
  });
  afterEach(() => {
    vi.useRealTimers();
    document.getElementById(props.elementId)?.remove();
    delete (window as { Pixel?: unknown }).Pixel;
  });

  it("says it did not load at the limit, then shows the form by itself when the script arrives", async () => {
    const { result, unmount } = renderHook(() => useInlinePaymobCard(props));

    act(() => vi.advanceTimersByTime(CARD_FORM_LIMIT_MS));
    expect(result.current.failed).toBe(true);
    expect(inlineCardFormStatus()).toBe("failed");

    // 62 s on dev: the download finishes long after the limit.
    act(() => vi.advanceTimersByTime(47_000));
    (window as { Pixel?: unknown }).Pixel = FakePixel;
    await act(async () => {
      arrive();
      await Promise.resolve();
    });

    expect(result.current.ready).toBe(true);
    expect(result.current.failed).toBe(false);
    expect(inlineCardFormStatus()).toBe("ready");
    // Paymob's own "Powered by paymob" line stays off: shoppers never see the gateway (D201).
    expect(pixelOptions?.showPaymobLogo).toBe(false);
    unmount();
  });
});
