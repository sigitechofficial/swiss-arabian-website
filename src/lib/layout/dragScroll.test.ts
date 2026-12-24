import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dragToScroll } from "./dragScroll";

let strip: HTMLElement;
let link: HTMLAnchorElement;
let stop: () => void;
const opened = vi.fn((event: Event) => event.preventDefault());

function pointer(type: string, target: EventTarget, clientX: number, pointerType = "mouse") {
  const event = new MouseEvent(type, { bubbles: true, clientX, button: 0 });
  Object.defineProperties(event, { pointerId: { value: 1 }, pointerType: { value: pointerType } });
  target.dispatchEvent(event);
}

beforeEach(() => {
  opened.mockClear();
  strip = document.createElement("ul");
  link = document.createElement("a");
  link.href = "/products/oud";
  link.addEventListener("click", opened);
  strip.append(link);
  document.body.append(strip);
  Object.defineProperties(strip, { scrollWidth: { value: 2000 }, clientWidth: { value: 800 } });
  strip.scrollBy = vi.fn();
  stop = dragToScroll(strip);
});
afterEach(() => {
  stop();
  strip.remove();
});

describe("dragToScroll", () => {
  it("follows the mouse, and the drag does not open the card", () => {
    pointer("pointerdown", link, 500);
    pointer("pointermove", window, 300);
    expect(strip.scrollLeft).toBe(200);
    pointer("pointerup", window, 300);
    link.click();
    expect(opened).not.toHaveBeenCalled();
    // The next press is a click again.
    pointer("pointerdown", link, 300);
    pointer("pointerup", window, 300);
    link.click();
    expect(opened).toHaveBeenCalledTimes(1);
  });

  it("a press that barely moves is a click", () => {
    pointer("pointerdown", link, 500);
    pointer("pointermove", window, 497);
    pointer("pointerup", window, 497);
    link.click();
    expect(strip.scrollLeft).toBe(0);
    expect(opened).toHaveBeenCalledTimes(1);
  });

  it("leaves touch to the browser", () => {
    pointer("pointerdown", link, 500, "touch");
    pointer("pointermove", window, 300, "touch");
    expect(strip.scrollLeft).toBe(0);
  });
});
