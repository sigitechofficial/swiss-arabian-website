import { describe, expect, it } from "vitest";
import { isRestingCopy, recentreIndex, reelCopies, reelStartIndex, reelStepTarget } from "./reelLoop";

describe("reel loop maths (UAE C79)", () => {
  it("draws three copies only when there is something to loop", () => {
    expect(reelCopies(0)).toBe(1);
    expect(reelCopies(1)).toBe(1);
    expect(reelCopies(2)).toBe(3);
    expect(reelCopies(9)).toBe(3);
  });

  it("starts on the middle slide of the middle copy", () => {
    expect(reelStartIndex(9)).toBe(13);
    expect(reelStartIndex(4)).toBe(5);
    expect(reelStartIndex(1)).toBe(0);
  });

  it("Next from the last slide of the resting copy goes one card right, into copy 2", () => {
    expect(reelStepTarget(17, 1, 9)).toBe(18);
    // ...and once settled there, the reel moves back to the first slide of the resting copy.
    expect(recentreIndex(18, 9)).toBe(9);
  });

  it("Previous from the first slide of the resting copy goes one card left, into copy 0", () => {
    expect(reelStepTarget(9, -1, 9)).toBe(8);
    expect(recentreIndex(8, 9)).toBe(17);
  });

  it("several quick arrow presses keep stepping one card at a time and stay on drawn cards", () => {
    let target = 13;
    for (let i = 0; i < 30; i += 1) target = reelStepTarget(target, 1, 9);
    expect(target).toBe(26);
    for (let i = 0; i < 30; i += 1) target = reelStepTarget(target, -1, 9);
    expect(target).toBe(0);
  });

  it("recentring keeps the slide and is a no-op inside the resting copy", () => {
    for (let index = 0; index < 27; index += 1) {
      const resting = recentreIndex(index, 9);
      expect(isRestingCopy(resting, 9)).toBe(true);
      expect(resting % 9).toBe(index % 9);
    }
    expect(recentreIndex(12, 9)).toBe(12);
  });

  it("without a loop the arrows stop at the ends", () => {
    expect(reelStepTarget(0, -1, 1)).toBe(0);
    expect(reelStepTarget(0, 1, 1)).toBe(0);
    expect(recentreIndex(0, 1)).toBe(0);
  });
});
