type LoadedFont = { style: { fontFamily: string } };

const families = (font: LoadedFont) =>
  font.style.fontFamily
    .split(",")
    .map((family) => family.trim())
    .filter(Boolean);

/**
 * The real families of the given fonts, without the resized local fallback next/font adds after each
 * (its name may be hashed, so it is read from the font, never written down).
 */
export function fontFamilies(...fonts: LoadedFont[]): string {
  return fonts
    .map((font) => families(font)[0])
    .filter(Boolean)
    .join(", ");
}

/**
 * The same, then a stand-in that holds the text's size until the fonts arrive. It is a face of our own in
 * globals.css, for Latin letters only. Never next/font's: that one is Arial with every letter Arial has, so Arabic,
 * Hebrew, Greek or Cyrillic text would stay in Arial, whatever font for it comes later in the stack.
 */
export function fontFamiliesWithStandIn(standIn: string, ...fonts: LoadedFont[]): string {
  return [fontFamilies(...fonts), `"${standIn}"`].filter(Boolean).join(", ");
}
