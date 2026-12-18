import sanitizeHtml from "sanitize-html";

/**
 * Page and policy text (from Shopify or the admin) made safe to show:
 * normal text formatting, links, images, tables and embedded YouTube/Vimeo
 * videos are kept; scripts, styles, forms, event handlers and other sites'
 * frames are removed. Links to other sites open in a new tab.
 *
 * Of inline styles only `text-align` is kept (centred text from Shopify and the admin), and of
 * classes only the admin's named tones (`tone-accent`, `tone-muted`), which each brand colours
 * itself; `<mark>` is a highlight (UAE-G1152).
 *
 * `demoteH1`: for a body shown under the page's own H1 (pages and policies),
 * a heading 1 in the text becomes a heading 2, so the page keeps one H1.
 */
export function sanitizePageHtml(
  html: string | null | undefined,
  options: { demoteH1?: boolean } = {},
): string {
  if (!html?.trim()) return "";
  return sanitizeHtml(html, {
    allowedTags: [
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "p",
      "br",
      "hr",
      "blockquote",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "small",
      "sub",
      "sup",
      "span",
      "mark",
      "div",
      "ul",
      "ol",
      "li",
      "dl",
      "dt",
      "dd",
      "a",
      "img",
      "figure",
      "figcaption",
      "table",
      "thead",
      "tbody",
      "tfoot",
      "tr",
      "th",
      "td",
      "caption",
      "iframe",
    ],
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
      img: ["src", "alt", "title", "width", "height", "loading"],
      iframe: ["src", "title", "width", "height", "allow", "allowfullscreen"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan", "scope"],
      "*": ["dir", "lang", "style"],
    },
    allowedStyles: {
      "*": { "text-align": [/^(?:start|end|left|right|center|justify)$/] },
    },
    allowedClasses: { span: ["tone-accent", "tone-muted"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesAppliedToAttributes: ["href", "src"],
    allowProtocolRelative: false,
    allowedIframeHostnames: [
      "www.youtube.com",
      "www.youtube-nocookie.com",
      "player.vimeo.com",
    ],
    transformTags: {
      ...(options.demoteH1 ? { h1: "h2" } : {}),
      a: (tagName, attribs) => {
        const external = /^https?:\/\//i.test(attribs.href ?? "");
        return {
          tagName,
          attribs: external
            ? { ...attribs, target: "_blank", rel: "noopener noreferrer" }
            : { ...attribs, target: "", rel: "" },
        };
      },
      img: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, loading: "lazy" },
      }),
    },
    exclusiveFilter: (frame) =>
      frame.tag === "a" && !frame.attribs.href && !frame.text.trim(),
  });
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };

/** The text of a cleaned HTML fragment as a reader sees it: no tags, entities read, spaces collapsed. */
export function readableText(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#39|[a-z]+);/gi, (match, name: string) => ENTITIES[name.toLowerCase()] ?? match)
    .replace(/\s+/g, " ")
    .trim();
}

/** A heading's text compared as a reader sees it (case aside). */
function headingText(html: string): string {
  return readableText(html).toLocaleLowerCase();
}

/**
 * A cleaned body (from `sanitizePageHtml`) without an opening heading that only repeats the page's
 * own title, shown just above it. Imported pages often begin with their title again
 * ("Privacy Policy" twice). Only an exact match (case, spaces and entities aside) at the very start,
 * inside wrapper divs at most, is removed: a heading that says anything else stays.
 */
export function withoutRepeatedTitle(html: string, title: string | null | undefined): string {
  const wanted = headingText(title ?? "");
  if (!wanted) return html;
  const opening = /^(\s*(?:<div(?:\s[^>]*)?>\s*)*)<h([1-6])(?:\s[^>]*)?>([\s\S]*?)<\/h\2>\s*/i.exec(html);
  if (!opening || headingText(opening[3]) !== wanted) return html;
  return opening[1] + html.slice(opening[0].length);
}
