import { describe, expect, it } from "vitest";
import { cartAddOutcomeOf } from "./optimisticCart";

/** UAE-G248: a failed add (no connection, a server error) is not the cart refusing the item. */
describe("how a failed add to the bag ended", () => {
  it("the cart answered that it cannot take the item: refused", () => {
    expect(cartAddOutcomeOf({ status: 409 })).toBe("REFUSED");
    expect(cartAddOutcomeOf({ status: 422 })).toBe("REFUSED");
    expect(cartAddOutcomeOf({ status: 404 })).toBe("REFUSED");
  });

  it("it could not be asked or could not answer: failed", () => {
    expect(cartAddOutcomeOf(new TypeError("Failed to fetch"))).toBe("FAILED");
    expect(cartAddOutcomeOf({ status: 500 })).toBe("FAILED");
    expect(cartAddOutcomeOf({ status: 503 })).toBe("FAILED");
    expect(cartAddOutcomeOf({ status: 401 })).toBe("FAILED");
    expect(cartAddOutcomeOf({ status: 429 })).toBe("FAILED");
    expect(cartAddOutcomeOf(null)).toBe("FAILED");
  });
});
