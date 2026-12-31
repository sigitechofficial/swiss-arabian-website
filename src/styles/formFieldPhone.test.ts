import { describe, expect, it } from "vitest";
import { fieldPhoneNumber } from "./formField";

/** 799: without a width of its own the number box kept its natural 20 letters, and the form outgrew a phone. */
describe("the phone field's number box", () => {
  it("takes the width it is given and may shrink", () => {
    expect(fieldPhoneNumber.split(" ")).toEqual(expect.arrayContaining(["w-full", "min-w-0", "flex-1"]));
  });
});
