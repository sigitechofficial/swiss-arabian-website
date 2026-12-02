import { Outfit } from "next/font/google";

/**
 * The chat's reading font (user review 3 Dec): the house font is very wide, so a reply in the narrow chat
 * panel fits few words per line. Outfit is narrower and clean at small sizes. Self-hosted by next/font at
 * build time (no font request to Google from the shopper's browser). Used only for the text of the
 * messages, the comparison table and the message box (class `sa-assistant-text`); the header, buttons and
 * cards keep the house font. To go back: drop the variable from the panel and the class from globals.css.
 * Outfit has no Arabic letters: Arabic text falls back to the site's own stack.
 */
export const assistantFont = Outfit({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-assistant",
});
