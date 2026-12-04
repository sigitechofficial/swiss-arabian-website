import { describe, expect, it } from "vitest";
import { readFewLeft } from "./fewLeft";

describe("readFewLeft (UAE-G103)", () => {
  it("keeps the backend's count", () => {
    expect(readFewLeft({ fewLeft: 3 })).toBe(3);
  });

  it("is absent without a count, never worked out from the quantity", () => {
    expect(readFewLeft({ fewLeft: null })).toBeUndefined();
    expect(readFewLeft({})).toBeUndefined();
    expect(readFewLeft(null)).toBeUndefined();
    expect(readFewLeft({ fewLeft: 0 })).toBeUndefined();
    expect(readFewLeft({ fewLeft: 1.5 })).toBeUndefined();
    expect(readFewLeft({ availableQty: 2 } as { fewLeft?: number })).toBeUndefined();
  });
});
