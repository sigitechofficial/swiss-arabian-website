export type StoryChapter = {
  /** The chapter's pictures (cleaned <img> tags). */
  imagesHtml: string;
  /** Its heading's content, or "" for a chapter without one. */
  titleHtml: string;
  /** Its text (cleaned HTML): everything but the pictures and the heading. */
  bodyHtml: string;
};

export type StoryContent = {
  /**
   * The opening banner. Two picture-only blocks at the start are the old store's wide (desktop)
   * and square (phone) versions of the same banner, shown one at a time; one is shown on every
   * screen; more are shown in turn.
   */
  hero: { wide: string; phone: string | null } | null;
  extraHero: string[];
  chapters: StoryChapter[];
};

const IMG = /<img\b[^>]*>/gi;
const HEADING = /<h([1-6])(?:\s[^>]*)?>([\s\S]*?)<\/h\1>/i;
/** A paragraph that only holds pictures (or nothing), once the pictures are taken out. */
const EMPTY_PARAGRAPH = /<p(?:\s[^>]*)?>\s*(?:<br\s*\/?>\s*)*<\/p>/gi;

/**
 * A market's story page (cleaned HTML) read as a banner and chapters, so it can be laid out as a
 * story rather than a narrow column of pictures: the text is a list of blocks (top-level divs, as
 * imported); picture-only blocks at the start are the banner; every other block is a chapter of
 * pictures, a heading and text. Text not made of such blocks gives null (it is shown as it is).
 */
export function storySectionsFromHtml(html: string | null | undefined): StoryContent | null {
  const source = html?.trim();
  if (!source || !/^<div[\s>]/i.test(source) || !/<\/div>$/i.test(source)) return null;
  const inner = source.replace(/^<div(?:\s[^>]*)?>/i, "").replace(/<\/div>$/i, "");
  // Top-level blocks only: a block that holds its own divs is not split further.
  const blocks = inner.split(/<\/div>\s*<div(?:\s[^>]*)?>/i);
  if (blocks.length < 2 || blocks.some((block) => /<\/?div[\s>]/i.test(block))) return null;

  const read = blocks.map((block) => {
    const imagesHtml = (block.match(IMG) ?? []).join("");
    const heading = HEADING.exec(block);
    const rest = block
      .replace(IMG, "")
      .replace(heading?.[0] ?? "", "")
      .replace(EMPTY_PARAGRAPH, "")
      .trim();
    return { imagesHtml, titleHtml: heading?.[2]?.trim() ?? "", bodyHtml: rest };
  });

  const lead: string[] = [];
  while (read.length && read[0]!.imagesHtml && !read[0]!.titleHtml && !read[0]!.bodyHtml) {
    lead.push(read.shift()!.imagesHtml);
  }
  const chapters = read.filter((chapter) => chapter.imagesHtml || chapter.titleHtml || chapter.bodyHtml);
  if (!chapters.length) return null;
  return {
    hero: lead.length ? { wide: lead[0]!, phone: lead.length === 2 ? lead[1]! : null } : null,
    extraHero: lead.length > 2 ? lead.slice(1) : [],
    chapters,
  };
}
