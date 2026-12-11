import { afterEach, describe, expect, it, vi } from "vitest";
import { startScrollIfLong } from "./TopbarTicker";

function line(scrollWidth: number, clientWidth: number, dir: "ltr" | "rtl" = "ltr") {
  const p = document.createElement("p");
  p.dir = dir;
  p.style.direction = dir;
  const text = document.createElement("span");
  text.dataset.tickerText = "";
  text.textContent = "Orders will be delivered within 3-7 working days";
  p.append(text);
  Object.defineProperty(p, "scrollWidth", { value: scrollWidth });
  Object.defineProperty(p, "clientWidth", { value: clientWidth });
  document.body.append(p);
  return { p, text };
}

function motion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: reduce && query.includes("reduce") }));
  window.matchMedia = globalThis.matchMedia;
}

// QA-19: on a phone the top bar showed less than half of a long message, with no way to read the rest.
describe("a top bar message longer than its cell", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
  });

  it("slides once to its end, towards the start edge", () => {
    motion(false);
    const { p, text } = line(459, 209);
    const ms = startScrollIfLong(p);
    // 250px at 40px/s over the middle 64% of the animation.
    expect(ms).toBe(Math.round((250 / 40) * 1000 / 0.64));
    expect(text.style.getPropertyValue("--ticker-shift")).toBe("-250px");
    expect(text.style.animation).toContain("topbar-ticker-scroll");
  });

  it("slides the other way in Arabic", () => {
    motion(false);
    const { p, text } = line(459, 209, "rtl");
    startScrollIfLong(p);
    expect(text.style.getPropertyValue("--ticker-shift")).toBe("250px");
  });

  it("stays still when it fits, or when the shopper asked for less motion", () => {
    motion(false);
    expect(startScrollIfLong(line(200, 209).p)).toBe(0);
    motion(true);
    const { p, text } = line(459, 209);
    expect(startScrollIfLong(p)).toBe(0);
    expect(text.style.animation).toBe("");
  });
});
