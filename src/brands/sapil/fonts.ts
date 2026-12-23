import localFont from "next/font/local";
import { fontFamilies } from "@/fonts/fontStack";

/*
 * Sapil typefaces, from our own files (src/fonts/files, see src/fonts/README.txt): the build asks nobody
 * for a font. Only what v9 requests:
 *   Gloock 400 (display headings),
 *   Fraunces variable (wght + opsz 9–144; v9 uses 300–500), roman + italic (`.serif` accents),
 *   Poppins 300/400/500/600/700 (UI and body).
 * Each is split by letters (unicode-range) in two: the Latin files are preloaded; the extended Latin
 * ones (ğ, ł, ş…) are fetched only where such a letter is drawn.
 * Other writing systems get a face of their own, loaded only for their letters and placed after the
 * Latin face in every stack (theme.css): a language in a new script = one face here.
 *   Arabic script: IBM Plex Sans Arabic 300–700 (owner decision 2026-12-11).
 * SapilRoot sets `sapilFontFamilies` on the element that has data-brand="sapil".
 */
const gloock = localFont({
  src: [
    { path: "../../fonts/files/gloock-400-latin.woff2", weight: "400", style: "normal" },
  ],
  display: "swap",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" }],
});

const gloockExtended = localFont({
  src: [
    { path: "../../fonts/files/gloock-400-latin-ext.woff2", weight: "400", style: "normal" },
  ],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF" }],
});

const fraunces = localFont({
  src: [
    { path: "../../fonts/files/fraunces-variable-latin.woff2", weight: "100 900", style: "normal" },
    { path: "../../fonts/files/fraunces-variable-italic-latin.woff2", weight: "100 900", style: "italic" },
  ],
  display: "swap",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" }],
});

const frauncesExtended = localFont({
  src: [
    { path: "../../fonts/files/fraunces-variable-latin-ext.woff2", weight: "100 900", style: "normal" },
    { path: "../../fonts/files/fraunces-variable-italic-latin-ext.woff2", weight: "100 900", style: "italic" },
  ],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF" }],
});

const poppins = localFont({
  src: [
    { path: "../../fonts/files/poppins-300-latin.woff2", weight: "300", style: "normal" },
    { path: "../../fonts/files/poppins-400-latin.woff2", weight: "400", style: "normal" },
    { path: "../../fonts/files/poppins-500-latin.woff2", weight: "500", style: "normal" },
    { path: "../../fonts/files/poppins-600-latin.woff2", weight: "600", style: "normal" },
    { path: "../../fonts/files/poppins-700-latin.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" }],
});

const poppinsExtended = localFont({
  src: [
    { path: "../../fonts/files/poppins-300-latin-ext.woff2", weight: "300", style: "normal" },
    { path: "../../fonts/files/poppins-400-latin-ext.woff2", weight: "400", style: "normal" },
    { path: "../../fonts/files/poppins-500-latin-ext.woff2", weight: "500", style: "normal" },
    { path: "../../fonts/files/poppins-600-latin-ext.woff2", weight: "600", style: "normal" },
    { path: "../../fonts/files/poppins-700-latin-ext.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF" }],
});

/*
 * Arabic-script text. Not preloaded: the file is only fetched where Arabic letters are drawn, so an
 * English page never downloads it. It follows the Latin face in every Sapil stack (theme.css), so Latin
 * words in an Arabic sentence keep Poppins / Fraunces.
 */
const plexArabic = localFont({
  src: [
    { path: "../../fonts/files/ibm-plex-sans-arabic-300.woff2", weight: "300", style: "normal" },
    { path: "../../fonts/files/ibm-plex-sans-arabic-400.woff2", weight: "400", style: "normal" },
    { path: "../../fonts/files/ibm-plex-sans-arabic-500.woff2", weight: "500", style: "normal" },
    { path: "../../fonts/files/ibm-plex-sans-arabic-600.woff2", weight: "600", style: "normal" },
    { path: "../../fonts/files/ibm-plex-sans-arabic-700.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0600-06FF, U+750-77F, U+870-891, U+897-8E1, U+8E3-8FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC, U+102E0-102FB, U+10E60-10E7E, U+10EC2-10EC7, U+10EC9-10EEE, U+10EF0-10EFF, U+1EE00-1EE03, U+1EE05-1EE1F, U+1EE21-1EE22, U+1EE24, U+1EE27, U+1EE29-1EE32, U+1EE34-1EE37, U+1EE39, U+1EE3B, U+1EE42, U+1EE47, U+1EE49, U+1EE4B, U+1EE4D-1EE4F, U+1EE51-1EE52, U+1EE54, U+1EE57, U+1EE59, U+1EE5B, U+1EE5D, U+1EE5F, U+1EE61-1EE62, U+1EE64, U+1EE67-1EE6A, U+1EE6C-1EE72, U+1EE74-1EE77, U+1EE79-1EE7C, U+1EE7E, U+1EE80-1EE89, U+1EE8B-1EE9B, U+1EEA1-1EEA3, U+1EEA5-1EEA9, U+1EEAB-1EEBB, U+1EEF0-1EEF1" }],
});

/**
 * The font variables, with the real families only. next/font appends a metric-adjusted "… Fallback"
 * (local Arial/Times) face. Glyphs the webfont lacks (e.g. "→", not in Poppins' Latin file) would then
 * come from that resized Arial. v9 falls through to system-ui / Georgia instead, so SapilRoot sets these
 * inline; theme.css appends the v9 fallbacks.
 */
export const sapilFontFamilies = {
  "--font-sapil-gloock": fontFamilies(gloock, gloockExtended),
  "--font-sapil-fraunces": fontFamilies(fraunces, frauncesExtended),
  "--font-sapil-poppins": fontFamilies(poppins, poppinsExtended),
  "--font-sapil-arabic": fontFamilies(plexArabic),
} as const;
