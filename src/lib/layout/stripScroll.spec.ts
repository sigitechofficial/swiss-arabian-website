import { afterEach, describe, expect, it, vi } from "vitest";
import { centredScrollLeft, scrollStrip } from "./stripScroll";

function strip(dir: "ltr" | "rtl") {
  const el = document.createElement("ul");
  el.style.direction = dir;
  document.body.append(el);
  el.scrollBy = vi.fn();
  return el;
}

function rect(left: number, width: number): DOMRect {
  return { left, width, right: left + width, top: 0, bottom: 10, height: 10, x: left, y: 0, toJSON: () => ({}) } as DOMRect;
}

describe("arrow scrolling of horizontal strips in either reading direction (UAE-G872)", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("Next scrolls towards the later items: right on left-to-right pages, left on right-to-left pages", () => {
    const ltr = strip("ltr");
    scrollStrip(ltr, 1, 280);
    expect(ltr.scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: 280 }));
    const rtl = strip("rtl");
    scrollStrip(rtl, 1, 280);
    expect(rtl.scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: -280 }));
    scrollStrip(rtl, -1, 280);
    expect(rtl.scrollBy).toHaveBeenLastCalledWith(expect.objectContaining({ left: 280 }));
  });

  it("centres a card from where it is on screen, whatever the sign of scrollLeft", () => {
    const rtl = strip("rtl");
    Object.defineProperty(rtl, "scrollLeft", { value: -900, configurable: true });
    rtl.getBoundingClientRect = () => rect(0, 400);
    const card = document.createElement("li");
    card.getBoundingClientRect = () => rect(-300, 200); // centre at -200, strip centre at 200
    expect(centredScrollLeft(rtl, card)).toBe(-1300);
    const ltr = strip("ltr");
    Object.defineProperty(ltr, "scrollLeft", { value: 500, configurable: true });
    ltr.getBoundingClientRect = () => rect(0, 400);
    card.getBoundingClientRect = () => rect(500, 200); // centre at 600
    expect(centredScrollLeft(ltr, card)).toBe(900);
  });
});
