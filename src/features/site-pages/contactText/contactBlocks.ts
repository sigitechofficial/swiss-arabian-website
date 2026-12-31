import { splitHtmlSections } from "./htmlSections";

/**
 * A contact page: its Shopify template says so ("contact", "new-contact-us-page"), or it sits at
 * the contact address shops use (/pages/contact, /pages/contact-us; the one the footer and FAQ
 * link to). Pages copied from another brand keep the address but often lose the template.
 */
export function isContactPage(page: { handle: string; templateSuffix: string | null }): boolean {
  return Boolean(page.templateSuffix?.toLowerCase().includes("contact")) || /^contact(?:-us)?$/i.test(page.handle);
}

/**
 * A contact page's admin text (Pages & policies) cut into blocks for cards. Imported contact
 * pages label their parts with a bold-only line ("HEAD OFFICE") as often as with a heading, and
 * put each part's icon just before its label. Nothing is guessed from the wording: blocks follow
 * the text's own headings and labels, in any language.
 */
export type ContactBlock = { title: string; icon: string | null; html: string };
export type ContactBlocks = { intro: string; blocks: ContactBlock[] };

/** A paragraph holding only bold text: a label, read as a heading. */
const BOLD_LABEL = /<p\b[^>]*>\s*<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>\s*<\/p>/gi;
/** An image (optionally in a paragraph), then empty paragraphs, at the very end of a part. */
const TRAILING_IMAGE = /(?:<p\b[^>]*>\s*)?(<img\b[^>]*>)(?:\s*<\/p>)?(?:\s*<p\b[^>]*>\s*(?:<br\s*\/?>)?\s*<\/p>)*\s*$/i;
/** An image (optionally in a paragraph) at the very start of a part. */
const LEADING_IMAGE = /^\s*(?:<p\b[^>]*>\s*)?(<img\b[^>]*>)(?:\s*<\/p>)?/i;
const EMPTY_PARAGRAPHS = /<p\b[^>]*>\s*(?:<br\s*\/?>)?\s*<\/p>/gi;

/** One wrapper around the whole text (`<div>…</div>`, common in imported pages). */
const WRAPPER = /^\s*<(div|section|article)\b[^>]*>([\s\S]*)<\/\1>\s*$/i;

/**
 * A part's text without the boxes (`<div>`) of the page it was cut from: cutting the page at its headings
 * leaves boxes opened in one part and closed in another, which a browser repairs differently from the server
 * (the page then rebuilds on load). The parts are cards; their boxes add nothing.
 */
const BOXES = /<\/?(?:div|section|article)\b[^>]*>/gi;

function tidy(html: string): string {
  return html.replace(BOXES, "").replace(EMPTY_PARAGRAPHS, "").trim();
}

export function contactBlocks(html: string): ContactBlocks {
  const unwrapped = WRAPPER.exec(html)?.[2] ?? html;
  const labelled = unwrapped.replace(BOLD_LABEL, (whole, _tag: string, inner: string) =>
    /<(?!\/?(?:strong|b|em|i|span)\b)[a-z]/i.test(inner) ? whole : `<h3>${inner}</h3>`,
  );
  const split = splitHtmlSections(labelled);
  // An icon closing one part (the intro too) belongs to the next part's label.
  let carried: string | null = null;
  let intro = split.intro;
  if (split.sections.length) {
    const tail = TRAILING_IMAGE.exec(intro);
    if (tail) {
      carried = tail[1];
      intro = intro.slice(0, tail.index);
    }
  }
  const blocks: ContactBlock[] = split.sections.map((section, i) => {
    let body = section.html;
    let icon = carried;
    carried = null;
    if (!icon) {
      const lead = LEADING_IMAGE.exec(body);
      if (lead) {
        icon = lead[1];
        body = body.slice(lead[0].length);
      }
    }
    if (i + 1 < split.sections.length) {
      const tail = TRAILING_IMAGE.exec(body);
      if (tail) {
        carried = tail[1];
        body = body.slice(0, tail.index);
      }
    }
    return { title: section.title, icon, html: tidy(body) };
  });
  return { intro: tidy(intro), blocks: blocks.filter((b) => b.html || b.icon) };
}

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
/** A phone number: optional +, then digits with spaces, dots, dashes or brackets (7–15 digits: toll-free 800 numbers have 7). */
const PHONE = /\+?\d[\d\s().-]{5,}\d/g;
/** A date written with digits (2026-12-07, 07.12.2026, 07/12/2026) is not a phone number. */
const DATE_LIKE = /^\s*(?:\d{4}[-./]\d{1,2}[-./]\d{1,2}|\d{1,2}[-./]\d{1,2}[-./]\d{4})\s*$/;

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

/**
 * Email addresses and phone numbers in the text become links (mailto:, tel:), shown exactly as
 * written. Text already inside a link is left alone, and so is everything inside tags.
 */
export function linkContactDetails(html: string): string {
  let inLink = 0;
  return html
    .split(/(<[^>]+>)/)
    .map((part) => {
      if (part.startsWith("<")) {
        if (/^<a\b/i.test(part)) inLink += 1;
        else if (/^<\/a>/i.test(part)) inLink = Math.max(0, inLink - 1);
        return part;
      }
      if (inLink || !part.trim()) return part;
      return part
        .replace(EMAIL, (email) => `<a href="mailto:${escapeAttr(email)}" dir="ltr">${email}</a>`)
        .replace(PHONE, (phone, offset: number, whole: string) => {
          // Not inside an address just written as a link, and only real phone lengths.
          if (whole.slice(Math.max(0, offset - 7), offset).includes("mailto:")) return phone;
          const digits = phone.replace(/\D/g, "");
          if (digits.length < 7 || digits.length > 15 || DATE_LIKE.test(phone)) return phone;
          const tel = (phone.trim().startsWith("+") ? "+" : "") + digits;
          return `<a href="tel:${tel}" dir="ltr">${phone}</a>`;
        });
    })
    .join("");
}
