import { describe, expect, it } from "vitest";
import {
  DEDICATED_METAFIELD_LAYOUTS,
  fileName,
  isImageFile,
  moreDetailsFields,
  readStorefrontMetafields,
  referenceHref,
  safeHref,
} from "./storefrontMetafields";
import { PDP_TEXT_LAYOUT_KEYS } from "./pdpMetafields";

const field = (key: string, display: unknown, extra: Record<string, unknown> = {}) => ({
  key,
  type: "SINGLE_LINE_TEXT",
  isList: false,
  label: `Label ${key}`,
  group: null,
  display,
  ...extra,
});

describe("readStorefrontMetafields (the answer's typed list, UAE-G1145)", () => {
  it("an older backend without the list, or anything that isn't a list: no fields", () => {
    expect(readStorefrontMetafields(undefined)).toEqual([]);
    expect(readStorefrontMetafields(null)).toEqual([]);
    expect(readStorefrontMetafields({ longevity: 8 })).toEqual([]);
  });

  it("keeps every display kind the contract names, in the answer's order", () => {
    const list = readStorefrontMetafields([
      field("a", { kind: "text", text: "  Oud  " }),
      field("b", { kind: "number", value: 8, unit: null }, { type: "INTEGER" }),
      field("c", { kind: "boolean", value: false }, { type: "BOOLEAN" }),
      field("d", { kind: "date", value: "2026-12-19", withTime: false }, { type: "DATE" }),
      field("e", { kind: "url", url: "https://example.com/a" }, { type: "URL" }),
      field("f", { kind: "file", url: "/catalog/media/x.png", alt: null, width: 800, height: 400, mimeType: "image/png" }, { type: "FILE" }),
      field("g", { kind: "reference", ownerType: "PRODUCT", title: "Gharam", handle: "gharam" }, { type: "PRODUCT_REFERENCE" }),
      field("h", { kind: "list", items: [{ kind: "text", text: "Spring" }, { kind: "text", text: "Summer" }] }, { isList: true }),
    ]);
    expect(list.map((f) => f.key)).toEqual(["a", "b", "c", "d", "e", "f", "g", "h"]);
    expect(list[0]!.display).toEqual({ kind: "text", text: "Oud" });
    expect(list[5]!.display).toMatchObject({ kind: "file", width: 800, height: 400 });
    expect(list[7]!.isList).toBe(true);
  });

  it("leaves out what the page can't draw, never half a field", () => {
    const list = readStorefrontMetafields([
      field("no-label", { kind: "text", text: "x" }, { label: "  " }),
      field("bad-type", { kind: "text", text: "x" }, { type: "JSON" }),
      field("empty-text", { kind: "text", text: "" }),
      field("nan", { kind: "number", value: Number.NaN, unit: null }),
      field("bad-date", { kind: "date", value: "not a date", withTime: false }),
      field("script", { kind: "url", url: "javascript:alert(1)" }),
      field("protocol-relative", { kind: "url", url: "//evil.example" }),
      field("ref-other", { kind: "reference", ownerType: "CUSTOMER", title: "x", handle: "x" }),
      field("nested", { kind: "list", items: [{ kind: "list", items: [{ kind: "text", text: "x" }] }] }),
      field("unknown", { kind: "video", url: "https://x" }),
      field("ok", { kind: "text", text: "kept" }),
      field("ok", { kind: "text", text: "a second field with the same key" }),
    ]);
    expect(list.map((f) => f.key)).toEqual(["ok"]);
    expect(list[0]!.display).toEqual({ kind: "text", text: "kept" });
  });

  it("a list keeps its drawable items only", () => {
    const [list] = readStorefrontMetafields([
      field("l", { kind: "list", items: [{ kind: "url", url: "javascript:x" }, { kind: "text", text: "Musk" }] }, { isList: true }),
    ]);
    expect(list!.display).toEqual({ kind: "list", items: [{ kind: "text", text: "Musk" }] });
  });
});

describe("moreDetailsFields (fields without a layout of their own)", () => {
  const all = readStorefrontMetafields([
    ...DEDICATED_METAFIELD_LAYOUTS.PRODUCT.map((key) => field(key, { kind: "text", text: key })),
    ...DEDICATED_METAFIELD_LAYOUTS.COLLECTION.map((key) => field(`c:${key}`, { kind: "text", text: key }, { key })),
    field("longevity_hours", { kind: "number", value: 8, unit: null }),
  ]);

  it("a product page lists everything but its dedicated layouts", () => {
    const keys = moreDetailsFields(all, "PRODUCT").map((f) => f.key);
    expect(keys).toContain("longevity_hours");
    for (const key of DEDICATED_METAFIELD_LAYOUTS.PRODUCT) expect(keys).not.toContain(key);
  });

  it("a collection page lists everything but the hero's fields", () => {
    const keys = moreDetailsFields(all, "COLLECTION").map((f) => f.key);
    expect(keys).toContain("longevity_hours");
    for (const key of DEDICATED_METAFIELD_LAYOUTS.COLLECTION) expect(keys).not.toContain(key);
  });

  it("every text field the product page draws by key is a dedicated layout", () => {
    for (const key of PDP_TEXT_LAYOUT_KEYS) expect(DEDICATED_METAFIELD_LAYOUTS.PRODUCT).toContain(key);
  });

  it("nothing in, nothing out", () => {
    expect(moreDetailsFields(undefined, "PRODUCT")).toEqual([]);
    expect(moreDetailsFields([], "COLLECTION")).toEqual([]);
  });
});

describe("links and files", () => {
  it("a reference opens its page in the current market's path (LocaleLink adds the prefix)", () => {
    expect(referenceHref({ kind: "reference", ownerType: "PRODUCT", title: "x", handle: "gharam" })).toBe("/products/gharam");
    expect(referenceHref({ kind: "reference", ownerType: "COLLECTION", title: "x", handle: "oud & musk" })).toBe(
      "/collections/oud%20%26%20musk",
    );
  });

  it("only web addresses and site paths are links", () => {
    expect(safeHref("https://a.example")).toBe("https://a.example");
    expect(safeHref("/pages/care")).toBe("/pages/care");
    expect(safeHref("mailto:x@y.z")).toBeNull();
    expect(safeHref("data:text/html,x")).toBeNull();
  });

  it("a picture by its type, else by its file name; a document by its own name", () => {
    const file = (url: string, mimeType: string | null) =>
      ({ kind: "file", url, alt: null, width: null, height: null, mimeType }) as const;
    expect(isImageFile(file("/x", "image/webp"))).toBe(true);
    expect(isImageFile(file("/x.png", "application/pdf"))).toBe(false);
    expect(isImageFile(file("/a/b.JPG?v=2", null))).toBe(true);
    expect(isImageFile(file("/a/care.pdf", null))).toBe(false);
    expect(fileName("/media/Care%20guide.pdf?v=1")).toBe("Care guide.pdf");
  });
});
