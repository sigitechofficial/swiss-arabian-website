import { describe, expect, it } from "vitest";
import { merchCardToSummary } from "@/features/merchandising/utils/merchCardToSummary";
import type { StorefrontProductCard } from "@/features/merchandising/types/merch";
import type { CmsProductCard } from "../types/cmsHome.types";
import { mapCmsProduct } from "./mapCmsProduct";

const card = { productId: "p1", slug: "oud-75", name: "Oud", formatLabel: " EDP - 75ML ", targetGender: "UNISEX" };

/** The home page's cards lost them, so the line above the Add button was missing there (2026-12-28). */
describe("the bottle's type, size and who it is for reach the home page's cards", () => {
  it.each([
    ["a page section", (raw: object) => mapCmsProduct(raw as CmsProductCard)],
    ["a product rail", (raw: object) => merchCardToSummary(raw as StorefrontProductCard, "AED")],
  ])("from %s", (_where, map) => {
    expect(map(card)).toMatchObject({ formatLabel: "EDP - 75ML", targetGender: "UNISEX" });
    expect(map({ ...card, formatLabel: undefined, targetGender: undefined })).toMatchObject({ formatLabel: null, targetGender: null });
  });
});
