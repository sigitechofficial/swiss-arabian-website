/**
 * A legal document's plain text (the backend's subscription agreement), read into its parts so the
 * modal can draw it as numbered sections instead of one block of text (owner 2026-12-22: "a lot of
 * text only … just not look like a lot of text"). Only the shape is read, never the words: a
 * section starts with "<number>. " (Latin or Arabic-Indic digits), its heading is its first
 * sentence, and a line starting "- " or "• " is a list item. Text in any other shape comes back
 * with no sections, and the modal shows it as written.
 */
export type LegalBlock = { kind: "text"; text: string } | { kind: "list"; items: string[] };

export type LegalSection = {
  number: string;
  heading: string;
  blocks: LegalBlock[];
};

export type LegalDocument = {
  /** Text before the first section (usually the document's own title line). */
  intro: string;
  sections: LegalSection[];
};

const SECTION = /^\s*([0-9\u0660-\u0669\u06F0-\u06F9]{1,3})[.)]\s+([\s\S]+)$/u;
const ITEM = /^\s*[-•]\s+/u;
/** The heading is the first sentence: up to a full stop (Latin or Arabic) followed by a space. */
const HEADING = /^([\s\S]{2,90}?[.。۔])\s+([\s\S]*)$/u;

function blocksOf(paragraphs: string[]): LegalBlock[] {
  const blocks: LegalBlock[] = [];
  for (const paragraph of paragraphs) {
    const lines = paragraph.split("\n");
    let text: string[] = [];
    let items: string[] = [];
    const flushText = () => {
      if (text.length) blocks.push({ kind: "text", text: text.join(" ").trim() });
      text = [];
    };
    const flushItems = () => {
      if (items.length) blocks.push({ kind: "list", items });
      items = [];
    };
    for (const line of lines) {
      if (!line.trim()) continue;
      if (ITEM.test(line)) {
        flushText();
        items.push(line.replace(ITEM, "").trim());
      } else {
        flushItems();
        text.push(line.trim());
      }
    }
    flushText();
    flushItems();
  }
  return blocks.filter((block) => (block.kind === "text" ? block.text.length > 0 : block.items.length > 0));
}

export function readLegalDocument(raw: string): LegalDocument {
  const paragraphs = raw.replace(/\r\n?/g, "\n").split(/\n\s*\n/);
  const intro: string[] = [];
  const sections: Array<{ number: string; heading: string; paragraphs: string[] }> = [];
  for (const paragraph of paragraphs) {
    const match = SECTION.exec(paragraph.trim());
    if (match) {
      const [, number, rest] = match;
      const head = HEADING.exec(rest);
      sections.push({
        number,
        heading: head ? head[1].replace(/[.。۔]$/u, "") : "",
        paragraphs: [head ? head[2] : rest],
      });
    } else if (sections.length) {
      sections[sections.length - 1].paragraphs.push(paragraph);
    } else {
      intro.push(paragraph.trim());
    }
  }
  // Fewer than two sections is not a numbered document: the caller shows the text as written.
  if (sections.length < 2) return { intro: raw.trim(), sections: [] };
  return {
    intro: intro.filter(Boolean).join("\n\n"),
    sections: sections.map((section) => ({
      number: section.number,
      heading: section.heading,
      blocks: blocksOf(section.paragraphs),
    })),
  };
}

/**
 * A document's first line without the heading the modal already shows: "Subscription agreement:
 * Shaghaf Discovery" under the heading "Subscription agreement" reads "Shaghaf Discovery". Only an
 * exact repeat followed by a colon or dash is removed; anything else is kept as written.
 */
export function withoutRepeatedTitle(intro: string, title: string): string {
  const head = title.trim();
  if (!head || !intro.toLocaleLowerCase().startsWith(head.toLocaleLowerCase())) return intro;
  const rest = intro.slice(head.length);
  const match = /^\s*[:：،\-–—]\s*([\s\S]+)$/u.exec(rest);
  return match ? match[1].trim() : intro;
}
