import type { ReactNode } from "react";
// Sapil's tokens at the page root, for the shared widgets outside its subtree (UAE-G247).
import "./root-tokens.css";
import { sapilFontFamilies } from "./fonts";

/**
 * Sapil's page typeface at the root, for everything drawn outside its [data-brand="sapil"]
 * subtree: the consent banner, the shopping assistant, on-site messages. The shared stylesheet
 * gives the page Swiss Arabian's fonts (Benton Sans; "GE SS" for Arabic script), so those widgets
 * were set in another brand's type on the Sapil website. Sapil's font kit (Poppins, then its Arabic
 * face Almarai, then the system font) replaces both. next/font knows the family's real
 * name only at build time (it can be hashed), so it is written here, not in root-tokens.css.
 */
const SAPIL_SANS = `${sapilFontFamilies["--font-sapil-poppins"]}, ${sapilFontFamilies["--font-sapil-arabic"]}, system-ui, sans-serif`;
// Headings of the shared widgets (on-site campaigns, QA-88): Sapil's kit has one family for headings
// and text, so headings take the page font (Poppins, then Almarai for Arabic).
const SAPIL_DISPLAY = "var(--font-site)";
// font-synthesis: none — only the kit's real weights and styles are drawn; the browser never fakes a
// bold or an italic (e.g. Almarai has no italic and no 500/600: the nearest real face is used).
const ROOT_FONTS = `html:root{--font-site:${SAPIL_SANS};--brand-font-arabic:${SAPIL_SANS};--brand-font-heading:${SAPIL_DISPLAY};font-synthesis:none}`;

/** Sapil's additions to <head>: its page typeface. Its fonts are our own files (fonts.ts). */
export function BrandHead(): ReactNode {
  return <style data-sapil-root-fonts="">{ROOT_FONTS}</style>;
}
