/** XML-safe text. */
function x(value: string | null | undefined): string {
  return (value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export type AtomEntry = {
  id: string;
  url: string;
  title: string;
  summary: string;
  published: string | null;
  author: string;
  category: string;
  image: string;
};

/** An Atom 1.0 feed (RFC 4287): the newest entry's date is the feed's date. */
export function atomFeed(input: {
  id: string;
  title: string;
  language: string;
  self: string;
  home: string;
  entries: AtomEntry[];
}): string {
  const updated =
    input.entries.map((e) => e.published).filter((d): d is string => Boolean(d)).sort().pop() ??
    new Date(0).toISOString();
  const entries = input.entries
    .map(
      (e) => `  <entry>
    <id>${x(e.id)}</id>
    <title>${x(e.title)}</title>
    <link rel="alternate" type="text/html" href="${x(e.url)}"/>
    <updated>${x(e.published ?? updated)}</updated>
    ${e.published ? `<published>${x(e.published)}</published>` : ""}
    <author><name>${x(e.author)}</name></author>
    ${e.category ? `<category term="${x(e.category)}"/>` : ""}
    <summary type="text">${x(e.summary)}</summary>
    ${e.image ? `<link rel="enclosure" href="${x(e.image)}"/>` : ""}
  </entry>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${x(input.language)}">
  <id>${x(input.id)}</id>
  <title>${x(input.title)}</title>
  <updated>${x(updated)}</updated>
  <link rel="self" type="application/atom+xml" href="${x(input.self)}"/>
  <link rel="alternate" type="text/html" href="${x(input.home)}"/>
${entries}
</feed>
`;
}
