import { describe, expect, it } from "vitest";
import { isFilmReady, isRestingCopy, recentreIndex, reelCopies, reelStartIndex, reelStepTarget } from "./reelLoop";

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

  it("quick presses add up to at most one lap from the settled card, never to the strip's ends", () => {
    // Settled on 13 (middle copy): presses faster than the strip moves stop at 13 ± 8.
    let target = 13;
    for (let i = 0; i < 30; i += 1) target = reelStepTarget(target, 1, 9, 13);
    expect(target).toBe(21);
    for (let i = 0; i < 30; i += 1) target = reelStepTarget(target, -1, 9, 13);
    expect(target).toBe(5);
    // From the edges of the resting copy, the target still keeps two cards on each side.
    for (let settled = 9; settled <= 17; settled += 1) {
      let t = settled;
      for (let i = 0; i < 30; i += 1) t = reelStepTarget(t, 1, 9, settled);
      expect(t).toBeLessThanOrEqual(24);
      t = settled;
      for (let i = 0; i < 30; i += 1) t = reelStepTarget(t, -1, 9, settled);
      expect(t).toBeGreaterThanOrEqual(2);
    }
    // Two slides loop too: the target never reaches card 0 or card 5.
    expect(reelStepTarget(2, -1, 2, 2)).toBe(1);
    expect(reelStepTarget(1, -1, 2, 2)).toBe(1);
    expect(reelStepTarget(3, 1, 2, 3)).toBe(4);
    expect(reelStepTarget(4, 1, 2, 3)).toBe(4);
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

  it("makes ready the centred film and the two beside it, each once", () => {
    const ready = (centred: number, setSize: number, beside = 1) =>
      Array.from({ length: setSize * reelCopies(setSize) }, (_, i) => i).filter((i) =>
        isFilmReady(i, centred, setSize, beside),
      );
    expect(ready(13, 9)).toEqual([12, 13, 14]);
    // At the resting copy's edge, the twin of the outer card is ready for the move back.
    expect(ready(17, 9)).toEqual([9, 16, 17, 18]);
    expect(ready(18, 9)).toEqual([9, 10, 17, 18, 19]);
    expect(ready(0, 1)).toEqual([0]);
    // Five reels: two on each side.
    expect(ready(13, 9, 2)).toEqual([11, 12, 13, 14, 15]);
    expect(ready(18, 9, 2)).toEqual([9, 16, 17, 18, 19, 20]);
    // Never more films at once than a browser's six connections to one host.
    for (let centred = 1; centred < 26; centred += 1) {
      expect(ready(centred, 9).length).toBeLessThanOrEqual(6);
      expect(ready(centred, 9, 2).length).toBeLessThanOrEqual(6);
    }
  });
});
