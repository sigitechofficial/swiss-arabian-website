import { describe, expect, it } from "vitest";
import { afterSalesShipping } from "./eligibility";

describe("afterSalesShipping (wording of the after-sales note)", () => {
  it("tells shipped, not yet and off the delivery path apart", () => {
    expect(afterSalesShipping({ progressStep: 4 })).toBe("SHIPPED");
    expect(afterSalesShipping({ progressStep: 3 })).toBe("SHIPPED");
    expect(afterSalesShipping({ progressStep: 1 })).toBe("NOT_YET");
    expect(afterSalesShipping({ progressStep: null })).toBe("OFF_PATH");
    expect(afterSalesShipping(undefined)).toBe("NOT_YET");
  });
});
