import { describe, expect, it } from "vitest";
import { nearerHandle, priceAtPoint } from "./priceTrackPick";

const bar = { left: 100, width: 216 }; // 200 px between the handle centres' ends

describe("priceAtPoint", () => {
  it("reads the price under the pointer, from the start of the bar", () => {
    expect(priceAtPoint(108, bar, 100, 300, false)).toBe(100);
    expect(priceAtPoint(208, bar, 100, 300, false)).toBe(200);
    expect(priceAtPoint(308, bar, 100, 300, false)).toBe(300);
  });

  it("keeps a press past either end within the range", () => {
    expect(priceAtPoint(0, bar, 100, 300, false)).toBe(100);
    expect(priceAtPoint(999, bar, 100, 300, false)).toBe(300);
  });

  it("starts from the right in a right-to-left page", () => {
    expect(priceAtPoint(308, bar, 100, 300, true)).toBe(100);
    expect(priceAtPoint(158, bar, 100, 300, true)).toBe(250);
  });

  it("gives the floor when there is no range to pick from", () => {
    expect(priceAtPoint(200, bar, 100, 100, false)).toBe(100);
    expect(priceAtPoint(200, { left: 0, width: 10 }, 100, 300, false)).toBe(100);
  });
});

describe("nearerHandle", () => {
  it("moves the handle nearer the press", () => {
    expect(nearerHandle(120, 100, 200)).toBe("min");
    expect(nearerHandle(180, 100, 200)).toBe("max");
    expect(nearerHandle(150, 100, 200)).toBe("min");
  });

  it("moves the handle on the side pressed, outside the chosen range or on one spot", () => {
    expect(nearerHandle(50, 100, 200)).toBe("min");
    expect(nearerHandle(250, 100, 200)).toBe("max");
    expect(nearerHandle(160, 150, 150)).toBe("max");
    expect(nearerHandle(140, 150, 150)).toBe("min");
  });
});
