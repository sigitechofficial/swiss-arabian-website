import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { slideY, useStickyUnderHeader } from "./useStickyUnderHeader";

function Bar() {
  const ref = useStickyUnderHeader<HTMLDivElement>();
  return <div ref={ref} data-testid="bar" />;
}

/** A header `height` px high, slid by `slide`; `screenShift` is how far Safari left the screen below it. */
function mountHeader(box: () => { height: number; slide: number; screenShift?: number }) {
  const header = document.createElement("header");
  header.setAttribute("data-navbar", "");
  header.getBoundingClientRect = () => {
    const { height, slide, screenShift = 0 } = box();
    return { height, top: slide - screenShift, bottom: height + slide - screenShift } as DOMRect;
  };
  const styles = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) =>
    element === header
      ? ({ translate: box().slide ? `0px ${box().slide}px` : "none" } as CSSStyleDeclaration)
      : styles(element, pseudo),
  );
  document.body.appendChild(header);
  return header;
}

describe("useStickyUnderHeader (UAE C87)", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("sets the bar's top to the header's bottom edge, and follows it on scroll", async () => {
    let inFrame = false;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      // One frame each: the real one goes on until the header rests.
      if (!inFrame) {
        inFrame = true;
        cb(0);
        inFrame = false;
      }
      return 0;
    });
    let box = { height: 102.4, slide: 0 };
    mountHeader(() => box);
    const { getByTestId } = render(<Bar />);
    const bar = getByTestId("bar");
    expect(bar.style.getPropertyValue("--listing-sticky-top")).toBe("102px");

    box = { height: 105, slide: -40 };
    await act(async () => {
      window.dispatchEvent(new Event("scroll"));
    });
    expect(bar.style.getPropertyValue("--listing-sticky-top")).toBe("65px");
  });

  it("leaves out the 40px iPhone Safari's screen can stand below the pinned header", () => {
    // The owner's iPhone, Safari 26.5: the bar's top was 25px instead of 65px, behind the header.
    mountHeader(() => ({ height: 105, slide: -40, screenShift: 40 }));
    const { getByTestId } = render(<Bar />);
    expect(getByTestId("bar").style.getPropertyValue("--listing-sticky-top")).toBe("65px");
  });

  it("never goes above the top of the screen", () => {
    mountHeader(() => ({ height: 20, slide: -40 }));
    const { getByTestId } = render(<Bar />);
    expect(getByTestId("bar").style.getPropertyValue("--listing-sticky-top")).toBe("0px");
  });

  it("goes to the top of the screen when a phone's header is hidden, and follows its slide back", async () => {
    let nextFrame: FrameRequestCallback = () => {};
    let frames = 0;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((run) => {
      nextFrame = run;
      frames += 1;
      return frames;
    });
    let box = { height: 105, slide: -105 };
    const header = mountHeader(() => box);
    const { getByTestId } = render(<Bar />);
    const top = () => getByTestId("bar").style.getPropertyValue("--listing-sticky-top");
    expect(top()).toBe("0px");
    // Chrome's start and end of a slide come together, before the header has moved.
    header.dispatchEvent(new Event("transitionstart"));
    header.dispatchEvent(new Event("transitionend"));
    for (const slide of [-105, -105, -60, -20, 0]) {
      box = { height: 105, slide };
      nextFrame(0);
      expect(top()).toBe(`${105 + slide}px`);
    }
    // At rest it stops asking for frames.
    for (let i = 0; i < 40; i += 1) nextFrame(0);
    const asked = frames;
    header.dispatchEvent(new Event("transitionend"));
    expect(frames).toBeLessThanOrEqual(asked + 1);
  });

  it("follows the header that takes the old one's place", () => {
    let nextFrame: FrameRequestCallback = () => {};
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((run) => {
      nextFrame = run;
      return 1;
    });
    // Off the page an element measures 0, as in a browser.
    let height = 105;
    const old = mountHeader(() => ({ height, slide: 0 }));
    const { getByTestId } = render(<Bar />);
    old.remove();
    height = 0;
    mountHeader(() => ({ height: 97, slide: 0 }));
    window.dispatchEvent(new Event("scroll"));
    nextFrame(0);
    expect(getByTestId("bar").style.getPropertyValue("--listing-sticky-top")).toBe("97px");
  });
});

describe("slideY", () => {
  it.each([
    ["none", 0],
    ["", 0],
    ["0px -40px", -40],
    ["0px -100%", -105],
    ["0px calc(-50% + 0px)", -52.5],
    ["0px calc(0px - 50%)", -52.5],
  ])("reads %s", (translate, px) => {
    expect(slideY(translate, 105)).toBeCloseTo(px);
  });
});
