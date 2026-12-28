import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import type { ProductSummary } from "@/features/catalog/types/product";
import type { StorefrontProductCard } from "../types/merch";
import { readSellingMoney } from "@/features/catalog/utils/priceSummary";

/**
 * `marketCurrency`: the rail response's market currency (else the selected market's), for a card
 * whose price summary names none. No currency, no price (see `readSellingMoney`).
 */
export function merchCardToSummary(
  card: StorefrontProductCard,
  marketCurrency: string | null | undefined,
): ProductSummary | null {
  const slug = card.slug?.trim();
  if (!slug) return null;

  const summary = card.priceSummary ?? {};
  const { price, currency } = readSellingMoney(
    summary,
    marketCurrency,
    summary.price ?? summary.amount ?? summary.unitPrice,
  );

  const gallery = (card.images ?? [])
    .slice()
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((img) => resolveCatalogImageUrl(img.url))
    .filter((url): url is string => Boolean(url));
  const primary = resolveCatalogImageUrl(card.image);
  const imageUrls = [...new Set(primary ? [primary, ...gallery] : gallery)];

  return {
    id: card.productId,
    scentGroupCode: card.scentGroupCode?.trim() || null,
    formatLabel: card.formatLabel?.trim() || null,
    targetGender: card.targetGender ?? null,
    slug,
    title: card.name,
    subtitle: card.shortDescription ?? undefined,
    price,
    currency,
    imageUrl: imageUrls[0] ?? null,
    imageUrls,
    sku: card.sku ?? undefined,
    variantId: card.variantId ?? undefined,
    isSellable: card.isSellable && price != null,
    isVisible: card.isVisible,
    sellabilityStatus: card.sellabilityStatus ?? undefined,
    blockReasons: card.blockReasons,
    rating: card.rating,
    tags: Array.isArray(card.tags) ? card.tags : undefined,
  };
}
