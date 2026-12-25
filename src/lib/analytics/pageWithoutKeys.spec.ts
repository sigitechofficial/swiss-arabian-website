import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { pagePathWithoutKeys } from "./pageWithoutKeys";

// Every key here is made up. The backend has the same rule (src/common/utils/page-path-without-keys.ts) and the same
// file of cases: change both together, then the fingerprint in both tests.
const SAME_CASES_AS_THE_BACKEND = "22c0d6594a4ffb8b71ec27ac545474d7f741d5eb69fb9299e871046d83365a67";
type Case = [address: string, cut: string];
const CASES_TEXT = readFileSync(join(process.cwd(), "src/lib/analytics/page-path-cases.json"), "utf8");
const CASES = JSON.parse(CASES_TEXT) as {
  keys: Case[];
  besideKeys: Case[];
  checkoutLanguages: Case[];
  withoutKey: string[];
};
const PRIVATE = [...CASES.keys, ...CASES.besideKeys];

describe("a page address without the key to one shopper’s order or account", () => {
  it("is tested with the cases of the backend", () => {
    expect(createHash("sha256").update(CASES_TEXT).digest("hex")).toBe(SAME_CASES_AS_THE_BACKEND);
  });

  it("a second pass changes nothing, for every address of the lists, also with a blank behind it", () => {
    const addresses = [...PRIVATE.flat(), ...CASES.checkoutLanguages.flat(), ...CASES.withoutKey];
    const unstable = addresses
      .flatMap((address) => [address, `${address} `, `${address}%20`])
      .filter((address) => {
        const once = pagePathWithoutKeys(address);
        return pagePathWithoutKeys(once) !== once;
      });
    expect(unstable).toEqual([]);
  });

  it.each(PRIVATE)("%s is %s", (address, cut) => {
    expect(pagePathWithoutKeys(address)).toBe(cut);
    expect(pagePathWithoutKeys(cut)).toBe(cut);
  });

  it.each(PRIVATE)("%s: a language, a market or a store number before it changes nothing", (address, cut) => {
    for (const before of ["/ar", "/ar-ae", "/~KSA", "/~KSA/ar", "/61234567"]) {
      expect(pagePathWithoutKeys(before + address)).toBe(before + cut);
      expect(pagePathWithoutKeys(before + cut)).toBe(before + cut);
    }
  });

  it.each(CASES.checkoutLanguages)("a checkout names its language after the key: %s is %s", (address, cut) => {
    expect(pagePathWithoutKeys(address)).toBe(cut);
    expect(pagePathWithoutKeys(cut)).toBe(cut);
  });

  it.each(CASES.withoutKey)("%s has no key and stays", (address) => {
    expect(pagePathWithoutKeys(address)).toBe(address);
  });

  it("a query or a fragment never stays", () => {
    expect(pagePathWithoutKeys("/collections/sale?token=1#top")).toBe("/collections/sale");
  });

  it("is decoded once, so one page is one line", () => {
    const arabic = "/collections/\u0639\u0637\u0648\u0631";
    expect(pagePathWithoutKeys(encodeURI(arabic))).toBe(arabic);
    expect(pagePathWithoutKeys(arabic)).toBe(arabic);
    expect(pagePathWithoutKeys("/%2Fproducts%2Foud%3Futm_source=x")).toBe("/products/oud");
    // The key behind an encoded slash is found.
    expect(pagePathWithoutKeys("/orders%2F0a1b2c3d")).toBe("/orders");
  });

  it.each(["/products/100%", "/products/%d8%zz", "/products/50%2525-off"])(
    "a broken or doubled encoding stays as it came: %s",
    (address) => {
      expect(pagePathWithoutKeys(address)).toBe(address);
      expect(pagePathWithoutKeys(pagePathWithoutKeys(address))).toBe(address);
    },
  );
});
