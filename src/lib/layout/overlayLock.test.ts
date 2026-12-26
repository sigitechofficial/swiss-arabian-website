import { afterEach, describe, expect, it } from "vitest";
import { lockPageForOverlay, OVERLAY_OPEN_ATTRIBUTE } from "./overlayLock";

const html = () => document.documentElement;

afterEach(() => {
  html().removeAttribute(OVERLAY_OPEN_ATTRIBUTE);
  html().style.overflow = "";
});

describe("overlay lock (UAE-G715)", () => {
  it("marks the page and stops it scrolling while an overlay is open", () => {
    const unlock = lockPageForOverlay();
    expect(html()).toHaveAttribute(OVERLAY_OPEN_ATTRIBUTE);
    expect(html().style.overflow).toBe("hidden");
    // The body stays as it is: locked too, it became a scroll box and sticky bars jumped away.
    expect(document.body.style.overflow).toBe("");
    unlock();
    expect(html()).not.toHaveAttribute(OVERLAY_OPEN_ATTRIBUTE);
    expect(html().style.overflow).toBe("");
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
    html().style.overflow = "clip";
    const unlock = lockPageForOverlay();
    unlock();
    const other = lockPageForOverlay();
    unlock();
    expect(html()).toHaveAttribute(OVERLAY_OPEN_ATTRIBUTE);
    other();
    expect(html().style.overflow).toBe("clip");
  });
});

describe("a finger on an open overlay does not move the page behind (iPhone Safari)", () => {
  /** One finger from (100, 300) by (dx, dy); true when the browser was told not to scroll. */
  function swipe(target: Element, dx: number, dy: number, fingers = 1): boolean {
    const send = (type: string, x: number, y: number) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(event, "touches", { value: Array.from({ length: fingers }, () => ({ clientX: x, clientY: y })) });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    };
    send("touchstart", 100, 300);
    return send("touchmove", 100 + dx, 300 + dy);
  }

  function panel(overscroll: string, scrollTop: number) {
    document.body.innerHTML = `<div><div id="list" style="overflow-y:auto;overscroll-behavior-y:${overscroll}"><p id="line"></p></div><footer id="foot"></footer></div>`;
    const list = document.getElementById("list")!;
    Object.defineProperties(list, { scrollHeight: { value: 900 }, clientHeight: { value: 300 } });
    list.scrollTop = scrollTop;
    return { line: document.getElementById("line")!, foot: document.getElementById("foot")! };
  }

  let unlock = () => {};
  afterEach(() => {
    unlock();
    document.body.innerHTML = "";
  });

  it("stops a swipe on a part that does not scroll, both ways", () => {
    const { foot } = panel("auto", 100);
    unlock = lockPageForOverlay();
    expect(swipe(foot, 0, -40)).toBe(true);
    expect(swipe(foot, 0, 40)).toBe(true);
  });

  it("lets a list scroll while it has room, and stops the swipe at its end", () => {
    const { line } = panel("auto", 0);
    unlock = lockPageForOverlay();
    expect(swipe(line, 0, -40)).toBe(false);
    expect(swipe(line, 0, 40)).toBe(true);
  });

  it("leaves a list that keeps its own overscroll alone at its ends", () => {
    const { line } = panel("contain", 0);
    unlock = lockPageForOverlay();
    // jsdom does not compute overscroll-behavior from every version's style, so read it first.
    if (getComputedStyle(line.parentElement!).overscrollBehaviorY === "contain") expect(swipe(line, 0, 40)).toBe(false);
    expect(swipe(line, 0, -40)).toBe(false);
  });

  it("leaves sideways swipes and pinching alone, and everything once the overlay is closed", () => {
    const { foot } = panel("auto", 0);
    unlock = lockPageForOverlay();
    expect(swipe(foot, 60, 10)).toBe(false);
    expect(swipe(foot, 0, 40, 2)).toBe(false);
    unlock();
    expect(swipe(foot, 0, 40)).toBe(false);
  });
});
