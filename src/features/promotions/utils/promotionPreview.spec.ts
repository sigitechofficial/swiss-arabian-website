import { describe, expect, it } from "vitest";
import { resolvePromotionPreview } from "./promotionPreview";

describe("resolvePromotionPreview", () => {
  it("takes the token from the address and keeps it for the tab", () => {
    expect(resolvePromotionPreview("?promo_preview=abc.def", null)).toEqual({
      token: "abc.def",
      keep: "abc.def",
    });
  });

  it("uses the kept token when the address has none", () => {
    expect(resolvePromotionPreview("?page=2", "abc.def")).toEqual({ token: "abc.def", keep: undefined });
    expect(resolvePromotionPreview("", null)).toEqual({ token: null, keep: undefined });
  });

  it("'off' ends the preview", () => {
    expect(resolvePromotionPreview("?promo_preview=off", "abc.def")).toEqual({ token: null, keep: null });
  });
});
