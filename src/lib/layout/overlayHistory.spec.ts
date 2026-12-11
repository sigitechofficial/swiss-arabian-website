import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetOverlayHistory, trackOverlayInHistory } from "./overlayHistory";

/** Back to an entry whose state is `state` (what the browser does on Back). */
function back(state: unknown) {
  window.dispatchEvent(new PopStateEvent("popstate", { state }));
}

describe("Back closes the open sheet or dialog (UAE-G849)", () => {
  let backSpy: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    resetOverlayHistory();
    window.history.replaceState({ page: "A" }, "");
    backSpy = vi.spyOn(window.history, "back").mockImplementation(() => {});
  });
  afterEach(() => backSpy.mockRestore());

  it("adds an entry for the same page, keeping the page's own state", () => {
    const close = vi.fn();
    trackOverlayInHistory(close);
    expect(window.history.state).toEqual({ page: "A", __overlay: 1 });
  });

  it("Back closes the overlay and does not step back again", () => {
    const close = vi.fn();
    trackOverlayInHistory(close);
    back({ page: "A" });
    expect(close).toHaveBeenCalledTimes(1);
    expect(backSpy).not.toHaveBeenCalled();
  });

  it("closes only the top overlay when they are nested", () => {
    const outer = vi.fn();
    const inner = vi.fn();
    trackOverlayInHistory(outer);
    trackOverlayInHistory(inner);
    expect(window.history.state.__overlay).toBe(2);
    back({ page: "A", __overlay: 1 });
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });

  // Live on Azure dev (2026-12-11): closing an overlay took its entry off with history.back(),
  // which cancelled a navigation started in the same click (the bag's Checkout link, "Switch to
  // KSA" in the market dialog, the language switch in the phone menu).
  it("closed on the page, it never moves in the history: its entry is only marked closed", () => {
    const release = trackOverlayInHistory(vi.fn());
    release(); // e.g. the bag closing as its Checkout link starts the navigation
    expect(backSpy).not.toHaveBeenCalled();
    expect(window.history.state).toEqual({ page: "A", __overlay: 1, __overlayClosed: true });
  });

  it("Back from a closed overlay's entry goes on to the page before", () => {
    const release = trackOverlayInHistory(vi.fn());
    release();
    back({ page: "A" }); // the shopper's Back lands on the page's own entry (same address)
    expect(backSpy).toHaveBeenCalledTimes(1);
    back({ page: "before" }); // that step arrives: it stops there
    expect(backSpy).toHaveBeenCalledTimes(1);
  });

  it("opened again on its closed entry (React's double mount, a quick reopen) takes it back", () => {
    const pushSpy = vi.spyOn(window.history, "pushState");
    const close = vi.fn();
    const first = trackOverlayInHistory(close);
    first();
    trackOverlayInHistory(close);
    expect(pushSpy).toHaveBeenCalledTimes(1);
    expect(window.history.state).toEqual({ page: "A", __overlay: 1 });
    expect(backSpy).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
    pushSpy.mockRestore();
  });

  it("closed by Back, it takes nothing more off", () => {
    const release = trackOverlayInHistory(vi.fn());
    window.history.replaceState({ page: "A" }, ""); // the browser is on the page's entry now
    release();
    expect(backSpy).not.toHaveBeenCalled();
  });

  it("steps over an overlay entry left behind by a link inside it, once", () => {
    const release = trackOverlayInHistory(vi.fn());
    window.history.replaceState({ page: "B" }, ""); // a link opened page B; the overlay closed
    release();
    expect(backSpy).not.toHaveBeenCalled();
    back({ page: "A", __overlay: 1 }); // Back from B lands on the stale entry
    expect(backSpy).toHaveBeenCalledTimes(1);
    back({ page: "A" }); // the step over it arrives on page A: the shopper stays there
    expect(backSpy).toHaveBeenCalledTimes(1);
  });
});
