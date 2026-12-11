import type { ReactNode } from "react";
// Sapil's tokens at the page root, for the shared widgets outside its subtree (UAE-G247).
import "./root-tokens.css";
import { sapilFontFamilies } from "./fonts";

/**
 * Sapil's page typeface at the root, for everything drawn outside its [data-brand="sapil"]
 * subtree: the consent banner, the shopping assistant, on-site messages. The shared stylesheet
 * gives the page Swiss Arabian's fonts (Benton Sans; "GE SS" for Arabic script), so those widgets
 * were set in another brand's type on the Sapil website. Sapil's sans (Poppins, then Sapil's Arabic
 * face IBM Plex Sans Arabic, then the system font) replaces both. next/font knows the family's real
 * name only at build time (it can be hashed), so it is written here, not in root-tokens.css.
 */
const SAPIL_SANS = `${sapilFontFamilies["--font-sapil-poppins"]}, ${sapilFontFamilies["--font-sapil-arabic"]}, system-ui, sans-serif`;
// Headings of the shared widgets (on-site campaigns, QA-88): Sapil's display face, then the page's
// own font (SAPIL_SANS, which carries Sapil's Arabic face), so Arabic headings keep that face.
const SAPIL_DISPLAY = `${sapilFontFamilies["--font-sapil-gloock"]}, var(--font-site)`;
const ROOT_FONTS = `html:root{--font-site:${SAPIL_SANS};--brand-font-arabic:${SAPIL_SANS};--brand-font-heading:${SAPIL_DISPLAY}}`;

/** Sapil's additions to <head>: its page typeface. Its fonts are self-hosted through next/font (fonts.ts). */
export function BrandHead(): ReactNode {
  return <style data-sapil-root-fonts="">{ROOT_FONTS}</style>;
}
