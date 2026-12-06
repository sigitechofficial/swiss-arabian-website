import sanitizeHtml from "sanitize-html";

export function stripHtml(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

/**
 * Collection, category and product description HTML (from Shopify or the admin)
 * made safe to show inside a heading block: paragraphs, line breaks, lists and
 * emphasis only. Parsed with an allow-list (sanitize-html), never with regular
 * expressions: every other tag is removed (its text kept, except script/style),
 * and no attribute survives, so no event handler, style or link can run.
 */
export function sanitizeCatalogHtml(
  value: string | null | undefined,
): string {
  if (!value?.trim()) return "";
  return sanitizeHtml(value, {
    allowedTags: ["p", "br", "ul", "ol", "li", "strong", "em", "b", "i", "span"],
    allowedAttributes: { "*": ["dir", "lang"] },
    allowedSchemes: [],
    disallowedTagsMode: "discard",
  }).trim();
}
