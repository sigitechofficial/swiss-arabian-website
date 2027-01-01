/**
 * A bag or order line's size as the shopper reads it, or null when it says nothing: a placeholder
 * ("Default Title"), a size that repeats the product name, or an amount of nothing ("0", "0 ml": a
 * lighter has no size). A separator left at either end by an empty part ("- 300ml") is dropped, and so
 * is a full stop at the end ("MINI - 25 ML." repeats the name "Mini - 25 ML").
 */
export function distinctSize(title: string, sizeLabel?: string | null): string | null {
  const size = sizeLabel
    ?.replace(/\s+/g, " ")
    .replace(/^[\s\-\u2013\u2014\u00b7|/,]+|[\s\-\u2013\u2014\u00b7|/,.]+$/g, "");
  if (!size || /^default(\s+title)?$/i.test(size) || /^0+([.,]0+)?\s*\p{L}*$/u.test(size)) return null;
  return comparable(size) === comparable(title) ? null : size;
}

/** Case, spacing and the apostrophe's shape ("Collector’s" / "COLLECTOR'S") do not make another name. */
function comparable(text: string): string {
  return text
    .replace(/[\u2018\u2019\u02bc\u0060\u00b4]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\.+$/, "")
    .toLowerCase();
}
