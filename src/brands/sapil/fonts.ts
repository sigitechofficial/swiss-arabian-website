import localFont from "next/font/local";
import { fontFamilies } from "@/fonts/fontStack";

/*
 * Sapil typefaces: only the brand's own font kit ("Sapil Fonts", owner decision 2026-12-29), from our own
 * files (src/fonts/files, see src/fonts/README.txt); the build asks nobody for a font.
 *   English and every Latin-script language: Poppins, 200 / 300 / 400 / 500 / 600 / 700 / 800 / 900, roman and italic (200: the v2 landing
 *   page's thin titles).
 *   Arabic script: Almarai 300 / 400 / 700 / 800 (the kit has no other weights; a 500 or 600 request draws
 *   the nearest of these, never a faked weight, because SapilRoot turns font-synthesis off).
 * No other family is loaded for Sapil: headings, accents and body all use Poppins.
 * Each Latin face is split by letters (unicode-range) in two: the Latin files are preloaded; the extended
 * Latin ones (ğ, ł, ş…) are fetched only where such a letter is drawn. The Arabic file is fetched only
 * where Arabic letters are drawn.
 * SapilRoot sets `sapilFontFamilies` on the element that has data-brand="sapil".
 */
const poppins = localFont({
  src: [
    { path: "../../fonts/files/sapil-poppins-200-latin.woff2", weight: "200", style: "normal" },
    { path: "../../fonts/files/sapil-poppins-200-italic-latin.woff2", weight: "200", style: "italic" },
    { path: "../../fonts/files/sapil-poppins-300-latin.woff2", weight: "300", style: "normal" },
    { path: "../../fonts/files/sapil-poppins-300-italic-latin.woff2", weight: "300", style: "italic" },
    { path: "../../fonts/files/sapil-poppins-400-latin.woff2", weight: "400", style: "normal" },
    { path: "../../fonts/files/sapil-poppins-400-italic-latin.woff2", weight: "400", style: "italic" },
    { path: "../../fonts/files/sapil-poppins-500-latin.woff2", weight: "500", style: "normal" },
    { path: "../../fonts/files/sapil-poppins-500-italic-latin.woff2", weight: "500", style: "italic" },
    { path: "../../fonts/files/sapil-poppins-600-latin.woff2", weight: "600", style: "normal" },
    { path: "../../fonts/files/sapil-poppins-600-italic-latin.woff2", weight: "600", style: "italic" },
    { path: "../../fonts/files/sapil-poppins-700-latin.woff2", weight: "700", style: "normal" },
    { path: "../../fonts/files/sapil-poppins-700-italic-latin.woff2", weight: "700", style: "italic" },
    { path: "../../fonts/files/sapil-poppins-800-latin.woff2", weight: "800", style: "normal" },
    { path: "../../fonts/files/sapil-poppins-800-italic-latin.woff2", weight: "800", style: "italic" },
    { path: "../../fonts/files/sapil-poppins-900-latin.woff2", weight: "900", style: "normal" },
    { path: "../../fonts/files/sapil-poppins-900-italic-latin.woff2", weight: "900", style: "italic" },
  ],
  display: "swap",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" }],
});

const poppinsExtended = localFont({
  src: [
    { path: "../../fonts/files/sapil-poppins-200-latin-ext.woff2", weight: "200", style: "normal" },
    { path: "../../fonts/files/sapil-poppins-200-italic-latin-ext.woff2", weight: "200", style: "italic" },
    { path: "../../fonts/files/sapil-poppins-300-latin-ext.woff2", weight: "300", style: "normal" },
    { path: "../../fonts/files/sapil-poppins-300-italic-latin-ext.woff2", weight: "300", style: "italic" },
    { path: "../../fonts/files/sapil-poppins-400-latin-ext.woff2", weight: "400", style: "normal" },
    { path: "../../fonts/files/sapil-poppins-400-italic-latin-ext.woff2", weight: "400", style: "italic" },
    { path: "../../fonts/files/sapil-poppins-500-latin-ext.woff2", weight: "500", style: "normal" },
    { path: "../../fonts/files/sapil-poppins-500-italic-latin-ext.woff2", weight: "500", style: "italic" },
    { path: "../../fonts/files/sapil-poppins-600-latin-ext.woff2", weight: "600", style: "normal" },
    { path: "../../fonts/files/sapil-poppins-600-italic-latin-ext.woff2", weight: "600", style: "italic" },
    { path: "../../fonts/files/sapil-poppins-700-latin-ext.woff2", weight: "700", style: "normal" },
    { path: "../../fonts/files/sapil-poppins-700-italic-latin-ext.woff2", weight: "700", style: "italic" },
    { path: "../../fonts/files/sapil-poppins-800-latin-ext.woff2", weight: "800", style: "normal" },
    { path: "../../fonts/files/sapil-poppins-800-italic-latin-ext.woff2", weight: "800", style: "italic" },
    { path: "../../fonts/files/sapil-poppins-900-latin-ext.woff2", weight: "900", style: "normal" },
    { path: "../../fonts/files/sapil-poppins-900-italic-latin-ext.woff2", weight: "900", style: "italic" },
  ],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF" }],
});

/*
 * Arabic-script text. Not preloaded: the file is only fetched where Arabic letters are drawn, so an
 * English page never downloads it. It follows Poppins in every Sapil stack (theme.css), so Latin
 * words in an Arabic sentence keep Poppins.
 */
const almarai = localFont({
  src: [
    { path: "../../fonts/files/sapil-almarai-300-arabic.woff2", weight: "300", style: "normal" },
    { path: "../../fonts/files/sapil-almarai-400-arabic.woff2", weight: "400", style: "normal" },
    { path: "../../fonts/files/sapil-almarai-700-arabic.woff2", weight: "700", style: "normal" },
    { path: "../../fonts/files/sapil-almarai-800-arabic.woff2", weight: "800", style: "normal" },
  ],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0600-06FF, U+0750-077F, U+0870-088E, U+0890-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC" }],
});

/**
 * The font variables, with the real families only. next/font appends a metric-adjusted "… Fallback"
 * (local Arial) face; SapilRoot sets these inline and theme.css appends the system fallback instead.
 */
export const sapilFontFamilies = {
  "--font-sapil-poppins": fontFamilies(poppins, poppinsExtended),
  "--font-sapil-arabic": fontFamilies(almarai),
} as const;
