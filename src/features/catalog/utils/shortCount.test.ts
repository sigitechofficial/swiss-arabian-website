import { describe, expect, it } from "vitest";
import { shortCount } from "./shortCount";

describe("shortCount", () => {
  it.each([
    [7, "7"],
    [999, "999"],
    [1000, "1K"],
    [1234, "1.2K"],
    [1999, "1.9K"],
    [12345, "12K"],
    [123456, "123K"],
    [1250000, "1.2M"],
  ])("%i is %s", (count, short) => expect(shortCount(count, "en")).toBe(short));

  it("speaks the shopper's language, with Latin digits", () => {
    expect(shortCount(1234, "ar")).toMatch(/^1\.2\s\D+$/);
    expect(shortCount(1234, "fr")).toMatch(/^1,2\sk$/);
  });
});
