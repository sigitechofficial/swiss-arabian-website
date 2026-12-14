/** Hide placeholder sizes such as "Default Title" and sizes that repeat the product name. */
export function showsDistinctSize(title: string, sizeLabel?: string | null) {
  const size = sizeLabel?.replace(/\s+/g, " ").trim();
  if (!size || /^default(\s+title)?$/i.test(size)) return false;
  return comparable(size) !== comparable(title);
}

/** Case, spacing and the apostrophe's shape ("Collector’s" / "COLLECTOR'S") do not make another name. */
function comparable(text: string): string {
  return text.replace(/[\u2018\u2019\u02bc\u0060\u00b4]/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
}
