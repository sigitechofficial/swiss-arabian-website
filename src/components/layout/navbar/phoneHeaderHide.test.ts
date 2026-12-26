import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextPhoneHeader, phoneHeaderAtStart, watchShopperScroll, type PhoneHeader, type PhoneScroll } from "./phoneHeaderHide";

const scroll = (y: number, more: Partial<PhoneScroll> = {}): PhoneScroll => ({
  y,
  headerHeight: 105,
  offsetTop: 0,
  scale: 1,
  byShopper: true,
  keepShown: false,
  ...more,
});
/** The header after each of these positions in turn. */
const through = (start: PhoneHeader, ...steps: (number | PhoneScroll)[]) =>
  steps.reduce<PhoneHeader>((now, step) => nextPhoneHeader(now, typeof step === "number" ? scroll(step) : step), start);

const shown = phoneHeaderAtStart(300);
const hidden: PhoneHeader = { hidden: true, turn: 600, offsetTop: 0 };

// The owner, 2026-12-26: phones hide the whole header on the way down and show it on the way up.
describe("nextPhoneHeader", () => {
  it("hides on the way down and comes back on a small move up", () => {
    const down = through(shown, 310, 320, 330);
    expect(down.hidden).toBe(true);
    expect(through(down, 700, 695).hidden).toBe(true);
    expect(through(down, 700, 695, 690).hidden).toBe(false);
  });

  it("counts a slow scroll, a few pixels a frame", () => {
    expect(through(shown, ...Array.from({ length: 11 }, (_, i) => 302 + i * 2)).hidden).toBe(false);
    expect(through(shown, ...Array.from({ length: 12 }, (_, i) => 302 + i * 2)).hidden).toBe(true);
  });

  it("does not flicker under a finger that only trembles", () => {
    expect(through(shown, 312, 304, 314, 303, 315).hidden).toBe(false);
    expect(through(hidden, 595, 602, 594, 601, 593).hidden).toBe(true);
  });

  it("is always shown at the top of the page, where its place would be empty", () => {
    expect(through(phoneHeaderAtStart(0), 30, 60, 105).hidden).toBe(false);
    expect(through(hidden, scroll(80, { byShopper: false })).hidden).toBe(false);
  });

  it("is shown while a sheet is open or the keyboard's focus is in it", () => {
    expect(through(hidden, scroll(600, { keepShown: true })).hidden).toBe(false);
    expect(through(shown, scroll(500, { keepShown: true })).hidden).toBe(false);
  });

  it("leaves a scroll made by code out, and does not count its distance after", () => {
    expect(through(shown, scroll(1500, { byShopper: false }), 1510).hidden).toBe(false);
    expect(through(hidden, scroll(300, { byShopper: false }), 295).hidden).toBe(true);
  });

  it("leaves out a jump of iPhone Safari's screen inside the page, and a pinch", () => {
    expect(through(shown, scroll(340, { offsetTop: 40 })).hidden).toBe(false);
    // The screen stays 40px down: a real scroll still counts.
    expect(through(shown, scroll(340, { offsetTop: 40 }), scroll(370, { offsetTop: 40 })).hidden).toBe(true);
    expect(through(shown, scroll(400, { scale: 2 })).hidden).toBe(false);
  });
});

describe("watchShopperScroll", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("is active from a swipe to the end of its run-out", () => {
    const watch = watchShopperScroll();
    window.dispatchEvent(new Event("scroll"));
    expect(watch.active()).toBe(false);
    window.dispatchEvent(new Event("touchmove"));
    for (let i = 0; i < 5; i += 1) {
      vi.advanceTimersByTime(100);
      window.dispatchEvent(new Event("scroll"));
    }
    expect(watch.active()).toBe(true);
    vi.advanceTimersByTime(200);
    expect(watch.active()).toBe(false);
    watch.stop();
  });

  it("ends with a tap, so the jump of a link is not the shopper's scroll", () => {
    const watch = watchShopperScroll();
    window.dispatchEvent(new Event("touchmove"));
    window.dispatchEvent(new Event("click"));
    window.dispatchEvent(new Event("scroll"));
    expect(watch.active()).toBe(false);
    watch.stop();
  });

  it("knows the scroll keys", () => {
    const watch = watchShopperScroll();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
    expect(watch.active()).toBe(false);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "PageDown" }));
    expect(watch.active()).toBe(true);
    expect(watch.byPointer()).toBe(false);
    window.dispatchEvent(new Event("wheel"));
    expect(watch.byPointer()).toBe(true);
    watch.stop();
    expect(watch.active()).toBe(false);
  });
});
