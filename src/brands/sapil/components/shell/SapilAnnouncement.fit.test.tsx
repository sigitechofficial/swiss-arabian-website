import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const slide = vi.hoisted(() =>
  vi.fn((_ref: { current: HTMLElement | null }, _message: unknown, _options?: { firstChild?: boolean }) => 0),
);
vi.mock("@/components/layout/TopbarTicker", () => ({ useSlideIfLong: slide }));

import { SapilAnnouncement } from "./SapilAnnouncement";

const items = [{ message: "New: The Scent Society, four expressions, one signature", link: null }];

describe("Sapil top bar line (tester B13-2, B13-7)", () => {
  it("asks the shared ticker to slide the line when it is longer than its cell", () => {
    render(<SapilAnnouncement items={items} />);
    expect(slide).toHaveBeenCalled();
    const [ref, message, options] = slide.mock.calls.at(-1)!;
    // The shared slide (re-measured on resize, B14-1) gets the line: the holder's first child.
    expect(options).toEqual({ firstChild: true });
    expect(message).toMatch(/Scent Society/);
    const line = ref.current?.firstElementChild as HTMLElement;
    expect(line.querySelector("[data-ticker-text]")?.textContent).toMatch(/Scent Society/);
  });

  it("says the line's language only when it is a default-language fallback", () => {
    const { rerender } = render(<SapilAnnouncement items={items} />);
    expect(screen.getByText(/Scent Society/).closest("[data-ticker-text]")?.getAttribute("lang")).toBeNull();
    rerender(<SapilAnnouncement items={items} lang="en" />);
    expect(screen.getByText(/Scent Society/).closest("[data-ticker-text]")?.getAttribute("lang")).toBe("en");
  });
});
