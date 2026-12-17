import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { revealOnScroll } from "./revealOnScroll";

let show: (target: Element) => void;
let watched: Element[];
let disconnected: boolean;
const animate = vi.fn();

function section(html: string, top = 2000): HTMLElement {
  const node = document.createElement("section");
  node.innerHTML = html;
  node.querySelectorAll("*").forEach((el) => {
    el.getBoundingClientRect = () => ({ top }) as DOMRect;
  });
  document.body.append(node);
  return node;
}
const waiting = (node: HTMLElement) => node.querySelectorAll("[data-reveal-waiting]").length;
const delays = () => animate.mock.calls.map(([, timing]) => (timing as KeyframeAnimationOptions).delay);

beforeEach(() => {
  watched = [];
  disconnected = false;
  animate.mockReset();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: Array<{ target: Element; isIntersecting: boolean }>) => void) {
        show = (target) => callback([{ target, isIntersecting: true }]);
      }
      observe(el: Element) {
        watched.push(el);
      }
      unobserve() {}
      disconnect() {
        disconnected = true;
      }
    },
  );
  HTMLElement.prototype.animate = animate as unknown as typeof HTMLElement.prototype.animate;
});
afterEach(() => {
  vi.unstubAllGlobals();
  delete (HTMLElement.prototype as { animate?: unknown }).animate;
  document.body.innerHTML = "";
});

describe("revealOnScroll: the home page's headings and cards rise in as in the design", () => {
  it("a heading waits below the fold, then rises once", () => {
    const node = section("<header data-reveal>Best sellers</header>");
    revealOnScroll(node);
    expect(waiting(node)).toBe(1);
    show(watched[0]!);
    expect(waiting(node)).toBe(0);
    expect(delays()).toEqual([0]);
    show(watched[0]!);
    expect(animate).toHaveBeenCalledTimes(1);
  });

  it("a grid's cards come in one by one as each is seen; a swipe row's all together, staggered by four", () => {
    const grid = section('<div data-reveal="items"><a></a><a></a></div>');
    revealOnScroll(grid);
    expect(watched).toHaveLength(2);
    show(watched[1]!);
    expect(waiting(grid)).toBe(1);

    animate.mockReset();
    watched = [];
    const row = section(`<ul data-reveal="row">${"<li></li>".repeat(5)}</ul>`);
    revealOnScroll(row);
    expect(watched).toHaveLength(1);
    show(watched[0]!);
    expect(waiting(row)).toBe(0);
    expect(delays()).toEqual([0, 70, 140, 210, 0]);
  });

  it("what the shopper already sees is never hidden (UAE-G376)", () => {
    const node = section("<header data-reveal>Seen</header>", 100);
    expect(revealOnScroll(node)).toBeUndefined();
    expect(waiting(node)).toBe(0);
  });

  it("nothing moves or hides with reduced motion", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce") }));
    const node = section("<header data-reveal>Calm</header>");
    expect(revealOnScroll(node)).toBeUndefined();
    expect(waiting(node)).toBe(0);
  });

  it("leaving the page before it was seen leaves nothing hidden", () => {
    const node = section('<div data-reveal="items"><a></a></div>');
    revealOnScroll(node)?.();
    expect(waiting(node)).toBe(0);
    expect(disconnected).toBe(true);
  });
});
