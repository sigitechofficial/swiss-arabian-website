import { describe, expect, it } from "vitest";
import { readMarketPolicies } from "./sitePages.service";

describe("readMarketPolicies (UAE-G457)", () => {
  it("keeps the market's page per known policy type", () => {
    expect(
      readMarketPolicies({ TERMS: "/policies/terms-of-service", PRIVACY: "/pages/privacy-policy" }),
    ).toEqual({ TERMS: "/policies/terms-of-service", PRIVACY: "/pages/privacy-policy" });
  });

  it("links nothing it cannot trust: unknown types, OTHER, off-site or empty values", () => {
    expect(
      readMarketPolicies({
        OTHER: "/pages/cookies",
        WHATEVER: "/pages/x",
        TERMS: "https://elsewhere.example/terms",
        PRIVACY: "//elsewhere.example/privacy",
        REFUND: "",
      }),
    ).toEqual({});
    expect(readMarketPolicies(null)).toEqual({});
    expect(readMarketPolicies(["/pages/x"])).toEqual({});
  });
});
