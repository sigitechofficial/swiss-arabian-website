import { describe, expect, it } from "vitest";
import { effectiveProductSeo, parseSchemaOverride, productPageName, productPageTitle } from "./productSeo";

describe("effectiveProductSeo", () => {
  it("uses the market override over the brand value, ignoring empty overrides", () => {
    const seo = effectiveProductSeo(
      {
        title: "Brand title",
        robots: "index, follow",
        ogImage: "https://cdn/x.jpg",
        schemaEnabled: true,
        marketOverrides: {
          qtr: { title: "Qatar title", ogImage: "  ", schemaEnabled: false },
        },
      },
      "qtr",
    );
    expect(seo).toEqual({
      title: "Qatar title",
      robots: "index, follow",
      ogImage: "https://cdn/x.jpg",
      schemaEnabled: false,
    });
  });

  it("returns null without a package", () => {
    expect(effectiveProductSeo(null, "qtr")).toBeNull();
  });
});

describe("parseSchemaOverride", () => {
  it("parses objects and rejects bad JSON", () => {
    expect(parseSchemaOverride('{"@type":"Product"}')).toEqual({
      "@type": "Product",
    });
    expect(parseSchemaOverride("{oops")).toBeNull();
    expect(parseSchemaOverride("[1]")).toBeNull();
    expect(parseSchemaOverride(undefined)).toBeNull();
  });
});

describe("the title of a product page", () => {
  const product = { title: "SHAGHAF OUD MARINE" };

  it("without a title of staff's own: the name as the page writes it", () => {
    expect(productPageTitle(product, null, "shaghaf-oud-marine")).toBe("Shaghaf Oud Marine");
    expect(productPageName({ title: "THE COLLECTOR'S  EDITION III" }, "x")).toBe("The Collector's Edition III");
    expect(productPageName({ title: "شغف عود مارين" }, "x")).toBe("شغف عود مارين");
  });

  it("what staff wrote stays letter by letter, the market's before the brand's", () => {
    expect(productPageTitle({ ...product, seoTitle: "SHAGHAF OUD MARINE | SALE" }, null, "x")).toBe("SHAGHAF OUD MARINE | SALE");
    expect(productPageTitle({ ...product, seoTitle: "Listing" }, { title: "BUY OUD  NOW" }, "x")).toBe("BUY OUD  NOW");
  });

  it("without a product: the address", () => {
    expect(productPageTitle(null, null, "shaghaf-oud-marine")).toBe("shaghaf-oud-marine");
  });
});
