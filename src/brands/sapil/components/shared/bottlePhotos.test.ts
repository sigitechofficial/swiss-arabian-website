import { describe, expect, it } from "vitest";
import { chooseBottlePhotos, kindFromPixels, type PhotoKind } from "./bottlePhotos";

const SIZE = 24;
function picture(alphaAt: (x: number, y: number) => number) {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y += 1) for (let x = 0; x < SIZE; x += 1) data[(y * SIZE + x) * 4 + 3] = alphaAt(x, y);
  return data;
}
const choose = (kinds: Record<string, PhotoKind>, items = ["a", "b", "c"]) => chooseBottlePhotos(items, (s) => s, kinds);

describe("bottle photos", () => {
  it("knows a cut-out bottle by its see-through edges, even when it stands on the bottom edge", () => {
    expect(kindFromPixels(picture((x, y) => (x > 7 && x < 16 && y > 1 ? 255 : 0)))).toBe("cutout");
    expect(kindFromPixels(picture((x) => (x > 7 && x < 16 ? 255 : 0)))).toBe("cutout");
  });

  it("knows a scene photo, with or without rounded corners", () => {
    expect(kindFromPixels(picture(() => 255))).toBe("scene");
    expect(kindFromPixels(picture((x, y) => (x + y < 2 ? 0 : 255)))).toBe("scene");
  });

  it("waits until every photo is known", () => {
    expect(choose({ a: "scene", b: "cutout" }).mode).toBe("pending");
  });

  it("stacks only the cut-outs", () => {
    expect(choose({ a: "scene", b: "cutout", c: "cutout" })).toEqual({ mode: "bottles", shown: ["b", "c"] });
  });

  it("shows the first scene photo alone when there is no cut-out", () => {
    expect(choose({ a: "failed", b: "scene", c: "scene" })).toEqual({ mode: "scene", shown: ["b"] });
  });

  it("shows nothing when no photo loads", () => {
    expect(choose({ a: "failed", b: "failed", c: "failed" }).shown).toEqual([]);
  });
});
