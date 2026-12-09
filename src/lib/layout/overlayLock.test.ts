import { afterEach, describe, expect, it } from "vitest";
import { lockPageForOverlay, OVERLAY_OPEN_ATTRIBUTE } from "./overlayLock";

const html = () => document.documentElement;

afterEach(() => {
  html().removeAttribute(OVERLAY_OPEN_ATTRIBUTE);
  html().style.overflow = "";
  document.body.style.overflow = "";
});

describe("overlay lock (UAE-G715)", () => {
  it("marks the page and stops it scrolling while an overlay is open", () => {
    const unlock = lockPageForOverlay();
    expect(html()).toHaveAttribute(OVERLAY_OPEN_ATTRIBUTE);
    expect(html().style.overflow).toBe("hidden");
    expect(document.body.style.overflow).toBe("hidden");
    unlock();
    expect(html()).not.toHaveAttribute(OVERLAY_OPEN_ATTRIBUTE);
    expect(document.body.style.overflow).toBe("");
  });

  it("two overlays: the page unlocks only when the last one closes", () => {
    const sheet = lockPageForOverlay();
    const dialog = lockPageForOverlay();
    dialog();
    expect(html()).toHaveAttribute(OVERLAY_OPEN_ATTRIBUTE);
    sheet();
    expect(html()).not.toHaveAttribute(OVERLAY_OPEN_ATTRIBUTE);
  });

  it("restores what the page had before, and a second unlock changes nothing", () => {
    document.body.style.overflow = "clip";
    const unlock = lockPageForOverlay();
    unlock();
    const other = lockPageForOverlay();
    unlock();
    expect(html()).toHaveAttribute(OVERLAY_OPEN_ATTRIBUTE);
    other();
    expect(document.body.style.overflow).toBe("clip");
  });
});
