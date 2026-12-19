import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inlineCardFormStatus } from "../utils/inlineCardState";

// Each load answers as the test says: arrive (Pixel ready to start) or fail (the script did not load).
const loads: { resolve: () => void; reject: () => void }[] = [];
const reset = vi.fn();
vi.mock("../utils/paymobPixel", async (original) => {
  const real = await original<typeof import("../utils/paymobPixel")>();
  return {
    ...real,
    loadPaymobPixel: () => {
      let settle!: { resolve: () => void; reject: () => void };
      const promise = new Promise<void>((resolve, reject) => (settle = { resolve, reject: () => reject(new Error("no")) }));
      loads.push(settle);
      return { promise, cancel: () => undefined };
    },
    resetPaymobPixel: () => reset(),
  };
});
const reported = vi.hoisted(() => vi.fn());
vi.mock("../utils/cardFormIssue", async (original) => ({
  ...(await original<typeof import("../utils/cardFormIssue")>()),
  reportCardFormEvent: reported,
}));

import { CARD_FORM_LIMIT_MS, useInlinePaymobCard } from "./useInlinePaymobCard";
import { CARD_FORM_AUTO_RETRY_MS, CARD_FORM_RESTART_MS } from "../utils/cardFormIssue";

/**
 * Pixel 1.2.10 stand-in, as its source draws (see checkoutLoadingStates.spec): a shadow root with
 * its own bars and a hidden card frame; `_error` when its request is refused; `_root` it unmounts.
 */
type Behaviour = "hidden" | "shown" | "refused" | "throws";
let behaviour: Behaviour[] = [];
const instances: { unmount: ReturnType<typeof vi.fn>; frame: HTMLIFrameElement }[] = [];
class FakePixel {
  static _instances: Record<string, unknown> = {};
  _error: string | null = null;
  _root: { unmount: () => void };
  constructor(options: { elementId: string }) {
    const now = behaviour.shift() ?? "hidden";
    if (now === "throws") throw new Error("Pixel could not start");
    const host = document.getElementById(options.elementId)!;
    const holder = document.createElement("div");
    host.append(holder);
    const frame = document.createElement("iframe");
    frame.style.display = now === "shown" ? "block" : "none";
    holder.attachShadow({ mode: "open" }).append(frame);
    if (now === "refused") this._error = "Something went wrong while retrieving payment data.";
    const unmount = vi.fn(() => holder.remove());
    this._root = { unmount };
    instances.push({ unmount, frame });
    FakePixel._instances[options.elementId] = this;
  }
}

const props: {
  orderId: null;
  clientSecret: string;
  publicKey: string;
  elementId: string;
  customStyle: Record<string, unknown>;
  amountUpdatedAt?: number;
} = { orderId: null, clientSecret: "secret", publicKey: "pk", elementId: "fail-host", customStyle: {} };

async function settle(index: number, how: "resolve" | "reject") {
  await act(async () => {
    loads[index][how]();
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe("Paymob card form failures (owner, Azure dev 2026-12-18)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    loads.length = 0;
    instances.length = 0;
    behaviour = [];
    reset.mockClear();
    reported.mockClear();
    FakePixel._instances = {};
    const host = document.createElement("div");
    host.id = props.elementId;
    document.body.append(host);
  });
  afterEach(() => {
    vi.useRealTimers();
    document.getElementById(props.elementId)?.remove();
    delete (window as { Pixel?: unknown }).Pixel;
  });

  it("Pixel's grey bars with a hidden frame: our placeholder stays, the message at the limit, one remount only at the restart time, and the form when it shows", async () => {
    (window as { Pixel?: unknown }).Pixel = FakePixel;
    const { result, unmount } = renderHook(() => useInlinePaymobCard(props));
    await settle(0, "resolve");
    act(() => vi.advanceTimersByTime(CARD_FORM_LIMIT_MS - 1));
    // Before: ready after the frame's load / 8 s, with Pixel's bars on screen and nothing said.
    expect(result.current.ready).toBe(false);
    expect(result.current.failed).toBe(false);
    expect(inlineCardFormStatus()).toBe("loading");

    act(() => vi.advanceTimersByTime(1));
    expect(result.current.failed).toBe(true);
    expect(result.current.issue).toEqual({ reason: "frame_timeout", kind: "failed" });
    expect(inlineCardFormStatus()).toBe("failed");
    expect(reported).toHaveBeenCalledWith(expect.objectContaining({ provider: "paymob", stage: "frame", reason: "frame_timeout", outcome: "failed" }));

    // UAE-G1181: at the limit the load goes on (restarting it here made 16 s into 30 s on dev).
    expect(instances).toHaveLength(1);
    expect(instances[0].unmount).not.toHaveBeenCalled();
    // Still nothing at the restart time: Pixel is started once more (its own request has no timeout).
    act(() => vi.advanceTimersByTime(CARD_FORM_RESTART_MS - CARD_FORM_LIMIT_MS));
    await settle(1, "resolve");
    expect(instances).toHaveLength(2);
    expect(instances[0].unmount).toHaveBeenCalled();
    expect(result.current.failed).toBe(true);

    // The frame says it is ready: the form shows and the message goes (D217).
    act(() => {
      instances[1].frame.style.display = "block";
      vi.advanceTimersByTime(250);
    });
    expect(result.current.ready).toBe(true);
    expect(result.current.failed).toBe(false);
    expect(inlineCardFormStatus()).toBe("ready");
    expect(reported).toHaveBeenCalledWith(expect.objectContaining({ outcome: "recovered" }));
    unmount();
  });

  it("Pixel's request refused: retried by itself twice with back-off, then our message (never Pixel's English box)", async () => {
    (window as { Pixel?: unknown }).Pixel = FakePixel;
    behaviour = ["refused", "refused", "refused"];
    const { result } = renderHook(() => useInlinePaymobCard(props));
    await settle(0, "resolve");
    act(() => vi.advanceTimersByTime(250));
    expect(result.current.failed).toBe(false);
    expect(reported).toHaveBeenLastCalledWith(expect.objectContaining({ stage: "provider", reason: "provider_error", outcome: "retrying", attempt: 0 }));

    act(() => vi.advanceTimersByTime(CARD_FORM_AUTO_RETRY_MS[0]));
    await settle(1, "resolve");
    act(() => vi.advanceTimersByTime(250));
    expect(result.current.failed).toBe(false);

    act(() => vi.advanceTimersByTime(CARD_FORM_AUTO_RETRY_MS[1]));
    await settle(2, "resolve");
    act(() => vi.advanceTimersByTime(250));
    expect(instances).toHaveLength(3);
    expect(result.current.failed).toBe(true);
    expect(result.current.issue).toEqual({ reason: "provider_error", kind: "failed" });
    expect(reported).toHaveBeenLastCalledWith(expect.objectContaining({ outcome: "failed", attempt: 2 }));
  });

  it("the script fails to load: loaded again by itself, and a later success shows the form with no message", async () => {
    const { result } = renderHook(() => useInlinePaymobCard(props));
    await settle(0, "reject");
    expect(result.current.failed).toBe(false);
    act(() => vi.advanceTimersByTime(CARD_FORM_AUTO_RETRY_MS[0]));
    expect(reset).toHaveBeenCalledTimes(1);
    (window as { Pixel?: unknown }).Pixel = FakePixel;
    behaviour = ["shown"];
    await settle(1, "resolve");
    act(() => vi.advanceTimersByTime(250));
    expect(result.current.ready).toBe(true);
    expect(result.current.failed).toBe(false);
  });

  it("Pixel cannot start: retried, then the message; Try again starts a fresh round", async () => {
    (window as { Pixel?: unknown }).Pixel = FakePixel;
    behaviour = ["throws", "throws", "throws", "shown"];
    const { result } = renderHook(() => useInlinePaymobCard(props));
    await settle(0, "resolve");
    act(() => vi.advanceTimersByTime(CARD_FORM_AUTO_RETRY_MS[0]));
    await settle(1, "resolve");
    act(() => vi.advanceTimersByTime(CARD_FORM_AUTO_RETRY_MS[1]));
    await settle(2, "resolve");
    expect(result.current.failed).toBe(true);
    expect(result.current.issue?.reason).toBe("mount_failed");

    act(() => result.current.retry());
    expect(result.current.failed).toBe(false);
    await settle(3, "resolve");
    act(() => vi.advanceTimersByTime(250));
    expect(result.current.ready).toBe(true);
  });
  it("UAE-G1181: a form that shows just after the limit is kept (no restart): the message goes, one load only", async () => {
    (window as { Pixel?: unknown }).Pixel = FakePixel;
    const { result, unmount } = renderHook(() => useInlinePaymobCard(props));
    await settle(0, "resolve");
    act(() => vi.advanceTimersByTime(CARD_FORM_LIMIT_MS));
    expect(result.current.failed).toBe(true);
    act(() => {
      instances[0].frame.style.display = "block";
      vi.advanceTimersByTime(1_000);
    });
    expect(result.current.ready).toBe(true);
    expect(result.current.failed).toBe(false);
    expect(instances).toHaveLength(1);
    act(() => vi.advanceTimersByTime(CARD_FORM_RESTART_MS));
    expect(instances).toHaveLength(1);
    unmount();
  });

  it("UAE-G1181: every form that shows reports `loaded` once, with its step times", async () => {
    (window as { Pixel?: unknown }).Pixel = FakePixel;
    behaviour = ["shown"];
    const { result, unmount } = renderHook(() => useInlinePaymobCard({ ...props, sessionMs: 640 }));
    await settle(0, "resolve");
    act(() => vi.advanceTimersByTime(250));
    expect(result.current.ready).toBe(true);
    const loaded = reported.mock.calls.filter(([event]) => event.outcome === "loaded");
    expect(loaded).toHaveLength(1);
    expect(loaded[0][0]).toEqual(
      expect.objectContaining({ provider: "paymob", stage: "frame", reason: "ok", sessionMs: 640, scriptMs: expect.any(Number), frameMs: expect.any(Number) }),
    );
    unmount();
  });

  it("UAE-G1181: the total changed on the open intention: Pixel reads it again, nothing is started again", async () => {
    const updateIntentionData = vi.fn(() => Promise.resolve({}));
    (window as { Pixel?: unknown }).Pixel = Object.assign(FakePixel, { updateIntentionData });
    behaviour = ["shown"];
    const { result, rerender, unmount } = renderHook((p: typeof props & { amountUpdatedAt?: number }) => useInlinePaymobCard(p), {
      initialProps: props,
    });
    await settle(0, "resolve");
    act(() => vi.advanceTimersByTime(250));
    expect(result.current.ready).toBe(true);
    await act(async () => {
      rerender({ ...props, amountUpdatedAt: 1 });
      await Promise.resolve();
    });
    expect(updateIntentionData).toHaveBeenCalledWith(props.elementId);
    expect(instances).toHaveLength(1);
    expect(instances[0].unmount).not.toHaveBeenCalled();
    delete (FakePixel as { updateIntentionData?: unknown }).updateIntentionData;
    unmount();
  });
});
