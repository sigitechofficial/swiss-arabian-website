import { describe, expect, it } from "vitest";
import { receiptState } from "./receiptState";

describe("receiptState (D140)", () => {
  it("emailed only when the platform sends it", () => {
    expect(receiptState({ receiptEmail: { willSend: true }, customer: { email: "a@b.test" } })).toBe("emailed");
    expect(receiptState({ receiptEmail: { willSend: false }, customer: { email: "a@b.test" } })).toBe("none");
  });
  it("an older server (no answer) keeps the earlier wording", () => {
    expect(receiptState({ customer: { email: "a@b.test" } })).toBe("emailed");
    expect(receiptState({ customer: null })).toBe("inbox");
  });
});
