import type { ShopableVideoSlide, ShopableVideoView } from "../types/merch";
import { readSellingMoney, type SellingMoney } from "@/features/catalog/utils/priceSummary";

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
