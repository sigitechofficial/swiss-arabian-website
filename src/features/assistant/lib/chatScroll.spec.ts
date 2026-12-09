import { describe, expect, it } from "vitest";
import { hiddenContentBelow, jumpTarget } from "./chatScroll";

// A 400 px window; the content ends at 1000 px; under it an empty spacer up to 1300 px (scroll height).
const view = (scrollTop: number) => ({ scrollTop, clientHeight: 400 });

describe("chat scrolling: the empty spacer is not content (UAE-G202)", () => {
  it("sees nothing below once the content's end is on screen, even with the spacer under it", () => {
    expect(hiddenContentBelow(view(600), 1000)).toBe(0);
    // Measured against the scroll height (1300) this was 300 px and "More below" showed.
    expect(hiddenContentBelow(view(650), 1000)).toBe(0);
  });

  it("counts the content still hidden below", () => {
    expect(hiddenContentBelow(view(300), 1000)).toBe(300);
  });

  it("jumps to just past the content's end, not into the spacer", () => {
    expect(jumpTarget(view(100), 1000, null)).toBe(612);
  });

  it("jumps to the start of a waiting reply", () => {
    expect(jumpTarget(view(100), 1000, 700)).toBe(688);
  });

  it("never scrolls above the top", () => {
    expect(jumpTarget(view(0), 200, null)).toBe(0);
    expect(jumpTarget(view(0), 200, 5)).toBe(0);
  });
});
