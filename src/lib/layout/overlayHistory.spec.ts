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

  it("closed on the page, it takes its entry off so Back goes to the page before", async () => {
    const release = trackOverlayInHistory(vi.fn());
    release();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(backSpy).toHaveBeenCalledTimes(1);
  });

  it("opened again at once (React's double mount, a drawer that mounts open) keeps its entry", async () => {
    const pushSpy = vi.spyOn(window.history, "pushState");
    const close = vi.fn();
    const first = trackOverlayInHistory(close);
    first();
    trackOverlayInHistory(close);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(backSpy).not.toHaveBeenCalled();
    expect(pushSpy).toHaveBeenCalledTimes(1);
    expect(close).not.toHaveBeenCalled();
    pushSpy.mockRestore();
  });

  it("closed by Back, it takes nothing more off", () => {
    const release = trackOverlayInHistory(vi.fn());
    window.history.replaceState({ page: "A" }, ""); // the browser is on the page's entry now
    release();
    expect(backSpy).not.toHaveBeenCalled();
  });

  it("steps over an overlay entry left behind by a link inside it", async () => {
    const release = trackOverlayInHistory(vi.fn());
    window.history.replaceState({ page: "B" }, ""); // a link opened page B; the overlay closed
    release();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(backSpy).not.toHaveBeenCalled();
    back({ page: "A", __overlay: 1 }); // Back from B lands on the stale entry
    expect(backSpy).toHaveBeenCalledTimes(1);
  });
});
