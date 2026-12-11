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

  // Live on Azure dev (2026-12-11): Checkout in the bag closed the bag, and the real Back that
  // took its entry off cancelled the router's navigation to checkout.
  it("a link inside an open overlay to another page leaves the entry (no Back to cancel it)", async () => {
    const release = trackOverlayInHistory(vi.fn());
    const dialog = document.createElement("dialog");
    dialog.setAttribute("open", "");
    const link = document.createElement("a");
    link.href = "/checkout";
    link.addEventListener("click", () => release()); // the bag closes in the same click
    dialog.appendChild(link);
    document.body.appendChild(dialog);
    // Stands in for the router taking over the click (jsdom cannot navigate); added after the
    // overlay's own window listener, so that one still sees the click as not prevented.
    const router = (event: Event) => event.preventDefault();
    window.addEventListener("click", router);
    link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    window.removeEventListener("click", router);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(backSpy).not.toHaveBeenCalled();
    dialog.remove();
  });

  it("a link the page blocked (preventDefault) still takes the entry off", async () => {
    const release = trackOverlayInHistory(vi.fn());
    const dialog = document.createElement("dialog");
    dialog.setAttribute("open", "");
    const link = document.createElement("a");
    link.href = "/checkout";
    link.addEventListener("click", (event) => {
      event.preventDefault();
      release();
    });
    dialog.appendChild(link);
    document.body.appendChild(dialog);
    link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(backSpy).toHaveBeenCalledTimes(1);
    dialog.remove();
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
