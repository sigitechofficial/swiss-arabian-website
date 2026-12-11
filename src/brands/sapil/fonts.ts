import { Fraunces, Gloock, IBM_Plex_Sans_Arabic, Poppins } from "next/font/google";

/**
 * Sapil typefaces, self-hosted by next/font at build time. Only what v9 requests:
 *   Gloock 400 (display headings),
 *   Fraunces variable (wght + opsz 9–144; v9 uses 300–500), roman + italic (`.serif` accents),
 *   Poppins 300/400/500/600/700 (UI and body).
 * Each sets a CSS variable that theme.css reads (--sapil-serif / -sans / -display).
 * Other writing systems get a face of their own, loaded only for their letters (unicode-range) and
 * placed after the Latin face in every stack (theme.css): a language in a new script = one face here.
 *   Arabic script: IBM Plex Sans Arabic 300–700 (owner decision 2026-12-11), its Arabic subset only.
 * Apply `sapilFontVariables` on the same element as data-brand="sapil" (SapilRoot does).
 */
export const sapilGloock = Gloock({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  adjustFontFallback: false,
  variable: "--font-sapil-gloock",
});

export const sapilFraunces = Fraunces({
  // next/font only accepts the opsz axis with weight "variable" (one variable file per style);
  // v9 uses 300/400/500 from it, same file Google serves for the design's opsz request.
  weight: "variable",
  style: ["normal", "italic"],
  axes: ["opsz"],
  subsets: ["latin"],
  display: "swap",
  adjustFontFallback: false,
  variable: "--font-sapil-fraunces",
});

export const sapilPoppins = Poppins({
  weight: ["300", "400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
  adjustFontFallback: false,
  variable: "--font-sapil-poppins",
});

/**
 * Arabic-script text. Not preloaded: the file is only fetched where Arabic letters are drawn
 * (unicode-range), so an English page never downloads it. It follows the Latin face in every Sapil
 * stack (theme.css), so Latin words in an Arabic sentence keep Poppins / Fraunces.
 */
export const sapilPlexArabic = IBM_Plex_Sans_Arabic({
  weight: ["300", "400", "500", "600", "700"],
  subsets: ["arabic"],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  variable: "--font-sapil-arabic",
});

export const sapilFontVariables = [
  sapilGloock.variable,
  sapilFraunces.variable,
  sapilPoppins.variable,
  sapilPlexArabic.variable,
].join(" ");

/** First family of a next/font stack: the name next/font registered (hashed in some builds). */
const primary = (f: { style: { fontFamily: string } }) => f.style.fontFamily.split(",")[0].trim();

/**
 * The font variables reduced to the real family only. next/font appends a metric-adjusted
 * "… Fallback" (local Arial/Times) face, and Next 16.3 Turbopack emits it even with
 * adjustFontFallback:false. Glyphs the webfont lacks (e.g. "→", not in Poppins' latin subset)
 * would then come from that resized Arial. v9 falls through to system-ui / Georgia instead, so
 * SapilRoot sets these inline; theme.css appends the v9 fallbacks.
 */
export const sapilFontFamilies = {
  "--font-sapil-gloock": primary(sapilGloock),
  "--font-sapil-fraunces": primary(sapilFraunces),
  "--font-sapil-poppins": primary(sapilPoppins),
  "--font-sapil-arabic": primary(sapilPlexArabic),
} as const;

