import { readingFontStack } from "@/fonts/readingFont";

/**
 * The chat's reading font (user review 3 Dec): the house font is very wide, so a reply in the narrow chat
 * panel fits few words per line. Outfit is narrower and clean at small sizes (src/fonts/readingFont.ts).
 * Used only for the text of the messages, the comparison table and the message box (class
 * `sa-assistant-text`); the header, buttons and cards keep the house font. To go back: drop the variable
 * from the panel and the class from globals.css. Outfit has no Arabic letters: Arabic text falls back to
 * the site's own stack.
 */
export const assistantFontStyle = {
  "--font-assistant": readingFontStack,
} as const;
