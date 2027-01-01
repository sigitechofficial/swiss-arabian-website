import localFont from "next/font/local";
import { fontFamiliesWithStandIn } from "./fontStack";

const outfit = localFont({
  src: [{ path: "./files/outfit-variable-latin.woff2", weight: "400 700", style: "normal" }],
  display: "swap",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" }],
});

const outfitExtended = localFont({
  src: [{ path: "./files/outfit-variable-latin-ext.woff2", weight: "400 700", style: "normal" }],
  display: "swap",
  adjustFontFallback: false,
  preload: false,
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF" }],
});

/**
 * The reading font for long text where the house font (very wide) fits few words per line: Outfit,
 * narrower and clean at small sizes, from our own files (README.txt), never from Google. It has no
 * Arabic letters: placed before the site's stack, Arabic text keeps the site's Arabic face, and so does every other
 * script with the font that comes for it (the stand-in has Latin letters only).
 * Used by the chat (user review 3 Dec) and the Design 2 policy pages (owner 2026-12-29).
 */
export const readingFontStack = fontFamiliesWithStandIn("Outfit Latin Stand-in", outfit, outfitExtended);
