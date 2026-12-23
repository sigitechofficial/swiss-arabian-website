import localFont from "next/font/local";

/** The text logo's font (Cormorant Garamond 600), from our own file (src/fonts/README.txt). */
export const brandWordmarkFont = localFont({
  src: "../../../fonts/files/cormorant-garamond-600-latin.woff2",
  weight: "600",
  style: "normal",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});
