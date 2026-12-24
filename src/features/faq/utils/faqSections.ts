import { readableText } from "@/lib/html/readableText";

export type FaqItem = {
  id: string;
  /** The question (cleaned HTML, its "3." numbering removed). */
  questionHtml: string;
  /** The answer (cleaned HTML): everything up to the next question or topic. */
  answerHtml: string;
  /** Question and answer as plain text, for the search. */
  text: string;
};
export type FaqSection = { id: string; title: string; introHtml: string; items: FaqItem[] };
export type FaqContent = { introHtml: string; sections: FaqSection[] };

/** A `<p>` and what is inside it. */
const PARAGRAPH = /<p(\s[^>]*)?>([\s\S]*?)<\/p>/gi;
const LINE_BREAK = /<br\s*\/?>/i;

/**
 * Shopify FAQ answers often write paragraphs as lines in one `<p>`, split by `<br>`. Each line is
 * its own paragraph here, so answers get the page's paragraph spacing; an empty line (a trailing
 * `<br>`) is dropped.
 */
export function paragraphsFromLineBreaks(html: string): string {
  return html.replace(PARAGRAPH, (whole, attrs: string | undefined, inner: string) => {
    if (!LINE_BREAK.test(inner)) return whole;
    const lines = inner
      .split(new RegExp(LINE_BREAK.source, "gi"))
      .map((line) => line.trim())
      .filter((line) => line.replace(/&nbsp;|\s/g, "") !== "");
    return lines.map((line) => `<p${attrs ?? ""}>${line}</p>`).join("");
  });
}

const HEADING = /<h([2-4])(?:\s[^>]*)?>([\s\S]*?)<\/h\1>/gi;
/** "3.", "3)", "(3)", "٣." (Arabic-Indic digits) at the start of a question. */
const NUMBERING = /^(\s*(?:<[^>]+>\s*)*)\(?[0-9٠-٩۰-۹]{1,3}\s*[.)\-–:٫]\s*/;

/**
 * A market's FAQ page (cleaned HTML) read as topics and questions, so it can be shown as an
 * FAQ rather than one long text: with two heading levels, the higher one is a topic ("DELIVERY")
 * and the lower one a question; with one level, every heading is a question. An answer is the
 * text up to the next question or topic. Wrapper divs carry no meaning and are dropped. Text that
 * does not read as at least two answered questions gives null (it is shown as it is).
 */
export function faqSectionsFromHtml(html: string | null | undefined): FaqContent | null {
  if (!html?.trim()) return null;
  const flat = html.replace(/<\/?div(?:\s[^>]*)?>/gi, "");
  const all = [...flat.matchAll(HEADING)];
  if (!all.length) return null;
  const levels = [...new Set(all.map((h) => Number(h[1])))].sort((x, y) => x - y);
  const topicLevel = levels.length > 1 ? levels[0] : null;
  const questionLevel = levels.length > 1 ? levels[1] : levels[0];
  // Smaller headings inside an answer stay in the answer.
  const heads = all.filter((h) => Number(h[1]) <= questionLevel!);

  const sections: FaqSection[] = [];
  const sectionFor = () => {
    if (!sections.length) sections.push({ id: "faq-1", title: "", introHtml: "", items: [] });
    return sections[sections.length - 1]!;
  };
  heads.forEach((head, index) => {
    const end = head.index! + head[0].length;
    const next = heads[index + 1]?.index ?? flat.length;
    const content = flat.slice(end, next).trim();
    if (Number(head[1]) === topicLevel) {
      sections.push({ id: `faq-${sections.length + 1}`, title: readableText(head[2]!), introHtml: content, items: [] });
      return;
    }
    if (!content) return;
    const section = sectionFor();
    const questionHtml = head[2]!.replace(NUMBERING, "$1").trim();
    section.items.push({
      id: `${section.id}-${section.items.length + 1}`,
      questionHtml,
      answerHtml: paragraphsFromLineBreaks(content),
      text: `${readableText(questionHtml)} ${readableText(content)}`,
    });
  });

  const answered = sections.reduce((count, section) => count + section.items.length, 0);
  if (answered < 2) return null;
  return {
    introHtml: flat.slice(0, heads[0]!.index).trim(),
    sections: sections.filter((section) => section.items.length > 0),
  };
}
