import type { CSSProperties } from "react";
import { resolveStorefrontHost } from "@/lib/api/storefrontHost";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { readingFontStack } from "@/fonts/readingFont";
import { readSiteIntegrations } from "./siteIntegrations";
import { DEFAULT_PAGE_FONTS, type PageFont, type PageFonts } from "./siteIntegrations.types";

const FONT_STACK: Record<PageFont, string> = {
  BRAND: "var(--font-site)",
  READING: readingFontStack,
};

/**
 * The information pages' fonts as CSS variables for the `d2-fonts` wrapper (design2.css):
 * --d2-heading-font for headings, questions, buttons and figures, --d2-body-font for the rest.
 */
export function pageFontStyle(fonts: PageFonts): CSSProperties {
  return {
    "--d2-heading-font": FONT_STACK[fonts.heading],
    "--d2-body-font": FONT_STACK[fonts.body],
  } as CSSProperties;
}

/**
 * Server components: the fonts this request's information pages show (admin Website → Page designs
 * → Fonts), for the address and market of the request. The default fonts while they cannot be read.
 */
export async function pageFonts(): Promise<PageFonts> {
  try {
    const [host, market] = await Promise.all([resolveStorefrontHost(), resolveRequestCatalogMarket()]);
    return (await readSiteIntegrations(host, market.zoneCode || null)).pageFonts;
  } catch {
    return DEFAULT_PAGE_FONTS;
  }
}
