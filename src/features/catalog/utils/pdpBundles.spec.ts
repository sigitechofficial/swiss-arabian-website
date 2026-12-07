import { describe, expect, it } from "vitest";
import { parseProductSets, setForVariant } from "./pdpBundles";

const piece = (variantId: string, overrides: Record<string, unknown> = {}) => ({
  variantId,
  productId: `p-${variantId}`,
  sku: variantId.toUpperCase(),
  quantity: 1,
  unitPrice: "4.950",
  lineTotal: "4.950",
  isShown: true,
  isSellable: true,
  product: { name: `${variantId} mini`, slug: `${variantId}-mini`, image: `https://cdn.example/${variantId}.jpg` },
  ...overrides,
});

const saving = {
  bundleVariantId: "set-1",
  bundleSku: "SET1",
  source: "ADMIN",
  valueStatus: "SAVING",
  currencyCode: "KWD",
  bundlePrice: "31.500",
  componentsTotal: "39.600",
  saving: "8.100",
  savingPercent: 20,
  unknownReasons: [],
  components: [piece("ahmar", { quantity: 2 }), piece("royale")],
};

describe("parseProductSets", () => {
  it("keeps a computed saving with each shown piece's name, link and image", () => {
    const [set] = parseProductSets([saving]);
    expect(set).toMatchObject({
      variantId: "set-1",
      valueStatus: "SAVING",
      currency: "KWD",
      componentsTotal: 39.6,
      saving: 8.1,
      savingPercent: 20,
    });
    expect(set.pieces[0]).toEqual({
      variantId: "ahmar",
      quantity: 2,
      unitPrice: 4.95,
      product: { name: "ahmar mini", slug: "ahmar-mini", imageUrl: "https://cdn.example/ahmar.jpg" },
    });
  });

  it("tells no value when the backend could not compute one, and names no hidden piece", () => {
    const [set] = parseProductSets([
      {
        ...saving,
        valueStatus: "UNKNOWN",
        componentsTotal: null,
        saving: null,
        savingPercent: null,
        unknownReasons: ["COMPONENT_NOT_SHOWN"],
        components: [piece("ahmar"), piece("hidden", { isShown: false, product: null, unitPrice: null })],
      },
    ]);
    expect(set).toMatchObject({ valueStatus: "UNKNOWN", componentsTotal: null, saving: null, savingPercent: null });
    expect(set.pieces.map((p) => p.product?.name ?? null)).toEqual(["ahmar mini", null]);
  });

  it("never claims a saving the response does not hold", () => {
    const [noSaving] = parseProductSets([{ ...saving, valueStatus: "NO_SAVING", saving: "0.000", savingPercent: 0 }]);
    expect(noSaving).toMatchObject({ valueStatus: "NO_SAVING", saving: null, savingPercent: null });
    const [broken] = parseProductSets([{ ...saving, saving: null }]);
    expect(broken).toMatchObject({ valueStatus: "UNKNOWN", saving: null });
  });

  it("drops entries it cannot read", () => {
    expect(parseProductSets(undefined)).toEqual([]);
    expect(
      parseProductSets([
        { ...saving, valueStatus: "MAYBE" },
        { ...saving, currencyCode: "" },
        { ...saving, components: [{ variantId: "x", quantity: 0 }] },
      ]),
    ).toEqual([]);
  });
});

describe("setForVariant", () => {
  it("picks the variant on the page, else the first set", () => {
    const sets = parseProductSets([saving, { ...saving, bundleVariantId: "set-2" }]);
    expect(setForVariant(sets, "set-2")?.variantId).toBe("set-2");
    expect(setForVariant(sets, "other")?.variantId).toBe("set-1");
    expect(setForVariant([], "set-1")).toBeNull();
  });
});
