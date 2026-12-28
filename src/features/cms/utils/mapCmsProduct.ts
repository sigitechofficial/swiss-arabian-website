import type { ProductSummary } from "@/features/catalog/types/product";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import { stripHtml } from "@/features/catalog/utils/stripHtml";
import type { CmsProductCard } from "../types/cmsHome.types";
import { parseMoney } from "@/lib/format/money";
import { readFragranceFamilyCodes } from "@/features/catalog/utils/fragranceFamilyCodes";
import { readFewLeft } from "@/features/catalog/utils/fewLeft";
import { readInStock } from "@/features/catalog/utils/inStock";
import { readMarkdown, readSellingMoney } from "@/features/catalog/utils/priceSummary";

function galleryUrls(raw: CmsProductCard): string[] {
  const fromGallery = (raw.images ?? [])
    .filter((img) => {
      const type = img.mediaType?.trim().toUpperCase();
      return !type || type === "IMAGE";
    })
    .slice()
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((img) => resolveCatalogImageUrl(img.url))
    .filter((url): url is string => Boolean(url));

  const primary = resolveCatalogImageUrl(raw.image);
  const ordered = primary
    ? [primary, ...fromGallery.filter((url) => url !== primary)]
    : fromGallery;
  return [...new Set(ordered)];
}

/** Map CMS-resolved StorefrontProductCard → storefront ProductSummary. */
export function mapCmsProduct(raw: CmsProductCard): ProductSummary | null {
  if (!raw?.productId || !raw.slug?.trim()) return null;

  // The card's own currency (CMS cards are resolved per market); none: no price.
  const { price, currency } = readSellingMoney(raw.priceSummary);
  const availableQty = parseMoney(raw.inventorySummary?.availableQty);
  const inStock = readInStock(raw.inventorySummary);
  const imageUrls = galleryUrls(raw);
  // The server's markdown (UAE-G450); only with a price to mark down.
  const markdown = price != null ? readMarkdown(raw.priceSummary) : null;

  return {
    id: raw.productId,
    scentGroupCode: raw.scentGroupCode?.trim() || null,
    formatLabel: raw.formatLabel?.trim() || null,
    targetGender: raw.targetGender ?? null,
    slug: raw.slug.trim(),
    title: raw.name,
    // Plain text: short descriptions come from Shopify as HTML ("<p>…</p>").
    // Never the SKU: the subtitle is read by shoppers (UAE-G847).
    subtitle: stripHtml(raw.shortDescription) || undefined,
    price,
    currency,
    imageUrl: imageUrls[0] ?? null,
    imageUrls,
    sku: raw.sku ?? undefined,
    variantId: raw.variantId ?? undefined,
    isSellable: Boolean(raw.isSellable) && price != null,
    isVisible: Boolean(raw.isVisible),
    sellabilityStatus: raw.sellabilityStatus ?? undefined,
    inStock,
    availableQty: availableQty ?? undefined,
    fewLeft: readFewLeft(raw.inventorySummary),
    rating: raw.rating ?? null,
    blockReasons: raw.blockReasons,
    tags: Array.isArray(raw.tags) ? raw.tags : undefined,
    // The scent's main notes on the homepage cards.
    fragranceFamilyCodes: readFragranceFamilyCodes(raw.fragranceFamilyCodes),
    markdown,
    compareAtPrice: markdown?.compareAtPrice ?? null,
  };
}

export function mapCmsProducts(raw: unknown): ProductSummary[] {
  if (!Array.isArray(raw)) return [];
  const out: ProductSummary[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const mapped = mapCmsProduct(item as CmsProductCard);
    if (mapped) out.push(mapped);
  }
  return out;
}
