/**
 * The market's contact text, grouped into the sections and blocks the contact page lays out as
 * cards. The old store's text came wrapped (`<div>` per section, `<div><div>…` per row of blocks),
 * but text saved from the admin's editor is flat: headings, paragraphs and pictures one after the
 * other. Flat text is grouped here so both look the same:
 * - a heading starts a section (one card);
 * - a picture starts a block (an icon card); blocks that follow each other share a row;
 * - empty paragraphs (the editor's blank lines) are dropped.
 * Text that already has top-level `<div>`s is kept as written. Input is sanitised HTML (well formed).
 */

const VOID = new Set(["img", "br", "hr", "source", "wbr"]);

type TopNode = { tag: string; html: string };

/** The top-level nodes of well-formed HTML: elements (with their tag) and text runs ("#text"). */
function topLevelNodes(html: string): TopNode[] {
  const nodes: TopNode[] = [];
  const tagRe = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*?(\/?)>/g;
  let depth = 0;
  let start = 0;
  let topTag = "";
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(html))) {
    const [whole, closing, rawName, selfClosing] = m;
    const name = rawName.toLowerCase();
    if (depth === 0) {
      if (m.index > start) nodes.push({ tag: "#text", html: html.slice(start, m.index) });
      start = m.index;
      topTag = name;
    }
    if (closing) depth = Math.max(0, depth - 1);
    else if (!selfClosing && !VOID.has(name)) depth += 1;
    if (depth === 0) {
      nodes.push({ tag: topTag, html: html.slice(start, m.index + whole.length) });
      start = m.index + whole.length;
    }
  }
  if (start < html.length) nodes.push({ tag: "#text", html: html.slice(start) });
  return nodes;
}

const isBlank = (n: TopNode) =>
  n.tag === "#text"
    ? !n.html.replace(/&nbsp;|\u00a0/g, "").trim()
    : n.tag === "p" && !n.html.replace(/<\/?(?:p|br)\b[^>]*>|&nbsp;|\u00a0/gi, "").trim();

/** A picture on its own: `<img>`, or a paragraph or link holding only a picture. */
const isPicture = (n: TopNode) =>
  n.tag === "img" ||
  ((n.tag === "p" || n.tag === "a" || n.tag === "figure") &&
    /<img\b/i.test(n.html) &&
    !n.html.replace(/<[^>]*>|&nbsp;|\u00a0/g, "").trim());

const isHeading = (n: TopNode) => /^h[2-6]$/.test(n.tag);

export function contactSections(html: string): string {
  const nodes = topLevelNodes(html);
  if (nodes.some((n) => n.tag === "div")) return html;

  type Group = { block: boolean; parts: string[] };
  const groups: Group[] = [];
  for (const node of nodes) {
    if (isBlank(node)) continue;
    const current = groups.at(-1);
    if (isPicture(node)) groups.push({ block: true, parts: [node.html] });
    // A heading right under a picture names that block; otherwise it opens a section.
    else if (isHeading(node) && !(current?.block && current.parts.length === 1)) {
      groups.push({ block: false, parts: [node.html] });
    } else if (current) current.parts.push(node.html);
    else groups.push({ block: false, parts: [node.html] });
  }

  let out = "";
  for (let i = 0; i < groups.length; i += 1) {
    const group = groups[i];
    if (!group.block) {
      out += `<div>${group.parts.join("")}</div>`;
      continue;
    }
    let row = "";
    while (i < groups.length && groups[i].block) {
      row += `<div>${groups[i].parts.join("")}</div>`;
      i += 1;
    }
    i -= 1;
    out += `<div>${row}</div>`;
  }
  return out;
}
