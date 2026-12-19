import type {
  MetafieldPageOwner,
  StorefrontMetafield,
  StorefrontMetafieldDisplay,
  StorefrontMetafieldType,
} from "../types/storefrontMetafields";
import { PDP_TEXT_LAYOUT_KEYS } from "./pdpMetafields";
import { resolveCatalogImageUrl } from "./resolveCatalogImageUrl";

/**
 * Fields the pages draw in a layout of their own (design 3.11: special layouts by key, on purpose).
 * "More details" lists every other website-visible field, so a field the admin adds in Settings →
 * Metafields shows without a code change. Keep these lists short: a key belongs here only when a
 * page (or a listing, filter or tile) already reads it by name.
 */
export const DEDICATED_METAFIELD_LAYOUTS: Record<MetafieldPageOwner, readonly string[]> = {
  PRODUCT: [
    // Notes pyramid, notes heading and text, family, size, perfumer (`pickPdpMetafields`).
    ...PDP_TEXT_LAYOUT_KEYS,
    // Swiss Arabian's format line and Sapil's buy-box kicker read the product's concentration.
    "concentration",
    // Listing filters and cards (featured note, filter tags) and the tile colour.
    "featured_note",
    "filter_by",
    "tile_color",
    "bottle_color",
    // The product video player and the offer banners (`prVideo`, `offerBanners`).
    "pr_video",
    "offer_banner_image",
    "offer_banner_image_arabic",
    // The page heading and SEO text: page metadata, not a fact about the product.
    "seo_h1",
  ],
  COLLECTION: [
    // The collection hero: heading, description, SEO text and banners.
    "collection_name",
    "collection_heading",
    "collection_description",
    "seo_content",
    "seo_title",
    "seo_h1",
    "collection_banner",
    "collection_mobile_banner",
    "collection_banner_arabic",
    "collection_mobile_banner_arabic",
    // The fragrance notes library's tiles and the collection page's content blocks and questions.
    "fragrance_notes_tiles",
    "content_blocks",
    "content_heading",
    "faqs",
  ],
};

const TYPES: ReadonlySet<StorefrontMetafieldType> = new Set<StorefrontMetafieldType>([
  "SINGLE_LINE_TEXT",
  "MULTI_LINE_TEXT",
  "CHOICE",
  "INTEGER",
  "DECIMAL",
  "BOOLEAN",
  "DATE",
  "DATE_TIME",
  "URL",
  "FILE",
  "WEIGHT",
  "PRODUCT_REFERENCE",
  "COLLECTION_REFERENCE",
]);

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function nonEmpty(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function positive(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

/** A link a shopper may follow: a web address or a path on this site (never `javascript:` and the like). */
export function safeHref(value: unknown): string | null {
  const raw = nonEmpty(value);
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return null;
}

/** The value as the page can draw it; null drops it (an unknown kind, an unsafe link, an empty list). */
function readDisplay(raw: unknown, nested: boolean): StorefrontMetafieldDisplay | null {
  const value = record(raw);
  if (!value) return null;
  switch (value.kind) {
    case "text": {
      const text = nonEmpty(value.text);
      return text ? { kind: "text", text } : null;
    }
    case "number":
      return typeof value.value === "number" && Number.isFinite(value.value)
        ? { kind: "number", value: value.value, unit: nonEmpty(value.unit) }
        : null;
    case "boolean":
      return typeof value.value === "boolean" ? { kind: "boolean", value: value.value } : null;
    case "date": {
      const iso = nonEmpty(value.value);
      return iso && !Number.isNaN(Date.parse(iso)) ? { kind: "date", value: iso, withTime: value.withTime === true } : null;
    }
    case "url": {
      const url = safeHref(value.url);
      return url ? { kind: "url", url } : null;
    }
    case "file": {
      const url = safeHref(resolveCatalogImageUrl(nonEmpty(value.url)));
      return url
        ? {
            kind: "file",
            url,
            alt: nonEmpty(value.alt),
            width: positive(value.width),
            height: positive(value.height),
            mimeType: nonEmpty(value.mimeType),
          }
        : null;
    }
    case "reference": {
      const ownerType = value.ownerType === "PRODUCT" || value.ownerType === "COLLECTION" ? value.ownerType : null;
      const title = nonEmpty(value.title);
      const handle = nonEmpty(value.handle);
      return ownerType && title && handle ? { kind: "reference", ownerType, title, handle } : null;
    }
    case "list": {
      if (nested || !Array.isArray(value.items)) return null;
      const items = value.items
        .map((item) => readDisplay(item, true))
        .filter((item): item is StorefrontMetafieldDisplay => item !== null);
      return items.length ? { kind: "list", items } : null;
    }
    default:
      return null;
  }
}

/**
 * The answer's `metafields` list, checked item by item: a field the page can't draw is left out,
 * never shown half. Missing (an older backend) or not a list: none.
 */
export function readStorefrontMetafields(raw: unknown): StorefrontMetafield[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  return raw.flatMap((item): StorefrontMetafield[] => {
    const field = record(item);
    const key = nonEmpty(field?.key);
    const label = nonEmpty(field?.label);
    const type = field?.type as StorefrontMetafieldType;
    if (!field || !key || !label || !TYPES.has(type) || seen.has(key)) return [];
    const display = readDisplay(field.display, false);
    if (!display) return [];
    seen.add(key);
    return [{ key, type, isList: field.isList === true, label, group: nonEmpty(field.group), display }];
  });
}

/** The fields "More details" lists on a page of this record type: every one without its own layout. */
export function moreDetailsFields(
  fields: readonly StorefrontMetafield[] | null | undefined,
  owner: MetafieldPageOwner,
): StorefrontMetafield[] {
  if (!fields?.length) return [];
  const dedicated = new Set(DEDICATED_METAFIELD_LAYOUTS[owner]);
  return fields.filter((field) => !dedicated.has(field.key));
}

/** The page of a referenced record, inside the current market and language (`LocaleLink` adds the prefix). */
export function referenceHref(display: Extract<StorefrontMetafieldDisplay, { kind: "reference" }>): string {
  const base = display.ownerType === "PRODUCT" ? "/products/" : "/collections/";
  return `${base}${encodeURIComponent(display.handle)}`;
}

/** A link to another site (opens in a new tab and says so); a site path stays in the tab. */
export function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

/** Whether a file is shown as a picture (an image type, or an image file name when the type is unknown). */
export function isImageFile(display: Extract<StorefrontMetafieldDisplay, { kind: "file" }>): boolean {
  if (display.mimeType) return display.mimeType.toLowerCase().startsWith("image/");
  return /\.(avif|gif|jpe?g|png|svg|webp)(\?|#|$)/i.test(display.url);
}

/** The file's own name, for a link to a file that isn't a picture (shown as stored). */
export function fileName(url: string): string {
  const path = url.split(/[?#]/)[0] ?? url;
  const last = path.split("/").filter(Boolean).pop();
  try {
    return last ? decodeURIComponent(last) : url;
  } catch {
    return last ?? url;
  }
}
