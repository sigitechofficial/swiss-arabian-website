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

/** The same, then the first font's resized fallback: it holds the text's size until the font arrives. */
export function fontFamiliesWithFallback(...fonts: [LoadedFont, ...LoadedFont[]]): string {
  return [fontFamilies(...fonts), ...families(fonts[0]).slice(1)].filter(Boolean).join(", ");
}
