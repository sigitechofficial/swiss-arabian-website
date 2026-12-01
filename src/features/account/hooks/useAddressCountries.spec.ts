import { describe, expect, it } from "vitest";
import { addressCountryOptions } from "./useAddressCountries";

describe("address countries (from the backend, never a list in code)", () => {
  it("uses the market's delivery countries when its delivery methods name them", () => {
    const options = addressCountryOptions({
      deliveryCountries: ["KW", "bh"],
      marketCountries: ["AE", "KW", "QA"],
      locale: "en",
    });
    expect(options.map((o) => o.code)).toEqual(["KW", "BH"]);
    expect(options[0].name).toBe("Kuwait");
  });

  it("else the brand's market countries, in the backend's order, once each", () => {
    const options = addressCountryOptions({ marketCountries: ["QA", "kw", "QA", null], locale: "en" });
    expect(options.map((o) => o.code)).toEqual(["QA", "KW"]);
  });

  it("keeps a saved address's own country and names countries in the page language", () => {
    const options = addressCountryOptions({ marketCountries: ["KW"], keep: "OM", locale: "ar" });
    expect(options.map((o) => o.code)).toEqual(["KW", "OM"]);
    expect(options[0].name).toBe(new Intl.DisplayNames(["ar"], { type: "region" }).of("KW"));
  });

  it("lists no country it cannot know, rather than a fixed Gulf list", () => {
    expect(addressCountryOptions({ marketCountries: [], locale: "en" })).toEqual([]);
  });
});
