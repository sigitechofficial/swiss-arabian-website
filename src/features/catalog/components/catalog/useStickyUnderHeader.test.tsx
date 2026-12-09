import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useStickyUnderHeader } from "./useStickyUnderHeader";

function Bar() {
  const ref = useStickyUnderHeader<HTMLDivElement>();
  return <div ref={ref} data-testid="bar" />;
}

function mountHeader(bottom: () => number) {
  const header = document.createElement("header");
  header.setAttribute("data-navbar", "");
  header.getBoundingClientRect = () => ({ bottom: bottom() }) as DOMRect;
  document.body.appendChild(header);
  return header;
}

describe("useStickyUnderHeader (UAE C87)", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("sets the bar's top to the header's bottom edge, and follows it on scroll", async () => {
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    let bottom = 102.4;
    mountHeader(() => bottom);
    const { getByTestId } = render(<Bar />);
    const bar = getByTestId("bar");
    expect(bar.style.getPropertyValue("--listing-sticky-top")).toBe("102px");

    bottom = 65;
    await act(async () => {
      window.dispatchEvent(new Event("scroll"));
    });
    expect(bar.style.getPropertyValue("--listing-sticky-top")).toBe("65px");
  });

  it("never goes above the top of the screen", () => {
    mountHeader(() => -40);
    const { getByTestId } = render(<Bar />);
    expect(getByTestId("bar").style.getPropertyValue("--listing-sticky-top")).toBe("0px");
  });
});
