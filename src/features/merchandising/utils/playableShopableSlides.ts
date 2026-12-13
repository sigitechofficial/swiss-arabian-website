import type { ShopableVideoSlide, ShopableVideoView } from "../types/merch";
import { readMarkdown, readSellingMoney, type SellingMoney } from "@/features/catalog/utils/priceSummary";
import type { DisplayPriceInput } from "@/features/catalog/utils/displayPrice";

function isHttpsVideoUrl(url: string | null | undefined): boolean {
  const trimmed = url?.trim() ?? "";
  return /^https:\/\//i.test(trimmed);
}

/** Slides the Watch & Shop carousel may render — skip empty / non-https video. */
export function playableShopableSlides(
  data: ShopableVideoView | null | undefined,
): ShopableVideoSlide[] {
  if (!data?.available || !data.slides.length) return [];

  return data.slides
    .filter((slide) => isHttpsVideoUrl(slide.video?.url))
    .slice()
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

/** The slide product's price and currency; no price when the summary names no currency. */
export function parseShopablePrice(slide: Pick<ShopableVideoSlide, "priceSummary">): SellingMoney {
  return readSellingMoney(slide.priceSummary);
}

/**
 * The slide's product as the one display-price rule reads it (D56): its id, price, currency and the
 * server's markdown, so a reel shows this shopper's price like every product card.
 */
export function shopableDisplayInput(slide: Pick<ShopableVideoSlide, "productId" | "priceSummary">): DisplayPriceInput & { id: string } {
  const money = readSellingMoney(slide.priceSummary);
  return {
    id: slide.productId,
    price: money.price,
    currency: money.currency,
    markdown: money.price != null ? readMarkdown(slide.priceSummary) : null,
  };
}
