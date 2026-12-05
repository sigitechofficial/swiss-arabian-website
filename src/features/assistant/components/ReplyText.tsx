"use client";

import type { ReactNode } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useAssistantCopy } from "@/features/assistant/assistantCopy";
import { splitLinks } from "../lib/linkify";

/** A line that starts a list item: "- x", "• x", "* x", "1. x" or "1) x". */
const BULLET = /^\s*(?:[-•*]|\d+[.)])\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+/;

/** Links and our own paths inside a piece of plain text. Nothing but https links and our own paths becomes a link. */
function Linked({ text }: { text: string }): ReactNode {
  const copy = useAssistantCopy();
  return splitLinks(text).map((part, index) => {
    if (part.kind === "path") {
      // Named, so a shopper never reads an address like /track in a reply.
      const label = part.value.toLowerCase().startsWith("/track")
        ? copy("assistant.link.track")
        : copy("assistant.link.page");
      return (
        <LocaleLink key={index} href={part.value} className="font-semibold text-brand-accent underline decoration-brand-accent/30 underline-offset-4 hover:decoration-brand-accent">
          {label}
        </LocaleLink>
      );
    }
    if (part.kind === "url") {
      return (
        <a key={index} href={part.value} target="_blank" rel="noopener noreferrer" className="break-all font-semibold text-brand-accent underline decoration-brand-accent/30 underline-offset-4">
          {part.value}
        </a>
      );
    }
    return <span key={index}>{withEmails(part.value)}</span>;
  });
}

/** An email address inside a sentence becomes a mail link; ticket and order numbers stay whole. */
function withEmails(text: string): ReactNode {
  const parts = text.split(EMAIL_IN_TEXT);
  if (parts.length === 1) return withIdentifiers(text);
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <a key={index} href={`mailto:${part}`} dir="ltr" className="font-semibold text-brand-accent underline decoration-brand-accent/30 underline-offset-4">
        {part}
      </a>
    ) : (
      <span key={index}>{withIdentifiers(part)}</span>
    ),
  );
}

const EMAIL_IN_TEXT = /([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g;

/** Ticket, order and return numbers ("ST-MX3VGVGB-8D1148"): one unbroken piece, left to right. */
const IDENTIFIER = /\b([A-Z]{2,6}-[A-Z0-9]{3,12}(?:-[A-Z0-9]{2,12}){0,2})\b/g;

function withIdentifiers(text: string): ReactNode {
  const parts = text.split(IDENTIFIER);
  if (parts.length === 1) return text;
  return parts.map((part, index) =>
    index % 2 === 1 && /\d/.test(part) ? (
      <bdi key={index} dir="ltr" className="whitespace-nowrap">
        {part}
      </bdi>
    ) : (
      part
    ),
  );
}

/** "**bold**" becomes bold; everything else is text. No HTML is ever read from a reply. */
function Inline({ text }: { text: string }): ReactNode {
  const parts = text.split(/\*\*([^*\n]+)\*\*/g);
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <strong key={index} className="font-semibold">
        {part}
      </strong>
    ) : (
      <Linked key={index} text={part} />
    ),
  );
}

type Block =
  | { kind: "p"; lines: string[] }
  | { kind: "list"; ordered: boolean; items: string[] }
  /** Three or more "Label: value" lines (a product's price, size, notes): shown as a small table. */
  | { kind: "facts"; rows: Array<[string, string]> }
  /** A sentence that introduces what follows ("You can reach our customer care team here:"). */
  | { kind: "lead"; text: string }
  /** Ways to reach a person: each one a row with an icon and a link that acts (mail, call, WhatsApp). */
  | { kind: "contact"; rows: ContactRow[] };

type ContactRow = { kind: "email" | "phone" | "whatsapp" | "info"; label: string; value: string };

const EMAIL_VALUE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_VALUE = /^\+?[\d\s()-]{6,}$/;

function contactRow(label: string, value: string): ContactRow {
  const v = value.trim();
  if (EMAIL_VALUE.test(v)) return { kind: "email", label, value: v };
  if (/whats\s?app|واتساب/i.test(label) && PHONE_VALUE.test(v)) return { kind: "whatsapp", label, value: v };
  if (PHONE_VALUE.test(v)) return { kind: "phone", label, value: v };
  return { kind: "info", label, value: v };
}

/** "Top notes: Saffron, Oud": a short label, a colon, then the value. */
const FACT = /^([^:\n]{2,28}):\s+(\S.*)$/;

/** Paragraphs on blank lines; consecutive list lines become one list; a single line break stays a line break. */
export function replyBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const paragraph of text.replace(/\r\n/g, "\n").split(/\n{2,}/)) {
    let current: Block | null = null;
    for (const line of paragraph.split("\n")) {
      if (!line.trim()) continue;
      const item = BULLET.exec(line);
      if (item) {
        const ordered = NUMBERED.test(line);
        if (current && current.kind === "list" && current.ordered === ordered) current.items.push(item[1]);
        else {
          current = { kind: "list", ordered, items: [item[1]] };
          blocks.push(current);
        }
      } else if (current && current.kind === "p") {
        current.lines.push(line);
      } else {
        current = { kind: "p", lines: [line] };
        blocks.push(current);
      }
    }
  }
  // A run of three or more "Label: value" lines reads better as a table than as loose text.
  return blocks.flatMap((block): Block[] => {
    if (block.kind !== "p") return [block];
    // Contact details ("Email: care@…", "Phone: +971…") become a contact card; a line ending in ":"
    // before them reads as the card's lead-in.
    const factMatches = block.lines.map((line) => FACT.exec(line)).filter((m): m is RegExpExecArray => !!m);
    const contacts = factMatches.map((m) => contactRow(m[1], m[2]));
    if (contacts.some((c) => c.kind !== "info")) {
      const out: Block[] = [];
      const others = block.lines.filter((line) => !FACT.test(line));
      const lead = others.filter((line) => line.trim().endsWith(":"));
      const rest = others.filter((line) => !line.trim().endsWith(":"));
      for (const line of lead) out.push({ kind: "lead", text: line.trim() });
      out.push({ kind: "contact", rows: contacts });
      if (rest.length) out.push({ kind: "p", lines: rest });
      return out;
    }
    if (block.lines.length === 1 && block.lines[0].trim().endsWith(":")) {
      return [{ kind: "lead", text: block.lines[0].trim() }];
    }
    if (block.lines.length < 3) return [block];
    const facts = block.lines.filter((line) => FACT.test(line));
    if (facts.length < 3) return [block];
    const lead = block.lines.filter((line) => !FACT.test(line));
    const rows = facts.map((line) => {
      const m = FACT.exec(line) as RegExpExecArray;
      return [m[1], m[2]] as [string, string];
    });
    return [...(lead.length ? [{ kind: "p", lines: lead } as Block] : []), { kind: "facts", rows }];
  });
}

/** A reply as readable text: short paragraphs, real lists and bold where the reply asks for it. */
/**
 * The product names shown on the answer's cards, set in bold where the answer mentions them (any case, the
 * answer's own wording kept), so the shopper spots them at a glance. Only names of the cards: nothing the
 * answer writes can make other text bold this way.
 */
export function withNamesBold(text: string, names: readonly string[] | undefined): string {
  const wanted = [...new Set((names ?? []).map((n) => n.trim()).filter((n) => n.length >= 3))].sort((a, b) => b.length - a.length);
  if (wanted.length === 0) return text;
  const escaped = wanted.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(`\\*\\*[^*\\n]+\\*\\*|(${escaped.join("|")})`, "gi");
  // Text already bold stays as it is; a name elsewhere becomes bold.
  return text.replace(pattern, (match, name: string | undefined) => (name ? `**${match}**` : match));
}

export function ReplyText({ text, names }: { text: string; names?: string[] }) {
  const blocks = replyBlocks(withNamesBold(text, names));
  if (blocks.length === 0) return <p className="m-0" />;
  return (
    <div className="space-y-2.5 break-words [&_li::marker]:text-brand-accent" data-reply-text>
      {blocks.map((block, index) =>
        block.kind === "lead" ? (
          <p key={index} className="m-0 font-semibold">
            <Inline text={block.text} />
          </p>
        ) : block.kind === "contact" ? (
          <ContactCard key={index} rows={block.rows} />
        ) : block.kind === "facts" ? (
          <dl key={index} className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl bg-white px-3.5 py-3 text-[12.5px] ring-1 ring-black/[0.06]" data-reply-facts>
            {block.rows.map(([label, value], i) => (
              <div key={i} className="contents">
                <dt className="text-sa-primary/55">{label}</dt>
                <dd className="m-0 font-medium">
                  <Inline text={value} />
                </dd>
              </div>
            ))}
          </dl>
        ) : block.kind === "p" ? (
          <p key={index} className="m-0">
            {block.lines.map((line, i) => (
              <span key={i}>
                {i > 0 ? <br /> : null}
                <Inline text={line} />
              </span>
            ))}
          </p>
        ) : block.ordered ? (
          <ol key={index} className="m-0 list-decimal space-y-1 ps-5">
            {block.items.map((item, i) => (
              <li key={i}>
                <Inline text={item} />
              </li>
            ))}
          </ol>
        ) : (
          <ul key={index} className="m-0 list-disc space-y-1 ps-5">
            {block.items.map((item, i) => (
              <li key={i}>
                <Inline text={item} />
              </li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}

const ICONS: Record<ContactRow["kind"], ReactNode> = {
  email: <path d="M4 6h16v12H4zM4 7l8 6 8-6" />,
  phone: <path d="M6.5 3.5h3l1.5 4-2 1.2a11 11 0 0 0 6.3 6.3l1.2-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2Z" />,
  whatsapp: <path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8L4 20Zm5-11c0 3 3 6 6 6l1-1.5-2-1-1 1a5 5 0 0 1-2.5-2.5l1-1-1-2L9 9Z" />,
  info: <path d="M12 8h.01M11 12h1v5h1M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Z" />,
};

function contactHref(row: ContactRow): string | null {
  const digits = row.value.replace(/[^\d+]/g, "");
  if (row.kind === "email") return `mailto:${row.value}`;
  if (row.kind === "phone") return `tel:${digits}`;
  if (row.kind === "whatsapp") return `https://wa.me/${digits.replace(/^\+/, "")}`;
  return null;
}

/** Customer-care details as a small card: each way to reach a person is one tap. */
function ContactCard({ rows }: { rows: ContactRow[] }) {
  return (
    <ul className="m-0 list-none divide-y divide-black/[0.06] overflow-hidden rounded-xl bg-white p-0 ring-1 ring-black/[0.06]" data-reply-contact>
      {rows.map((row, i) => {
        const href = contactHref(row);
        const body = (
          <>
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-cream text-brand-accent">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {ICONS[row.kind]}
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] text-sa-primary/55">{row.label}</span>
              <bdi dir={row.kind === "info" ? "auto" : "ltr"} className="block truncate text-[13px] font-semibold">
                {row.value}
              </bdi>
            </span>
          </>
        );
        return (
          <li key={i}>
            {href ? (
              <a
                href={href}
                {...(row.kind === "whatsapp" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="flex items-center gap-3 px-3.5 py-2.5 text-sa-primary no-underline transition hover:bg-cream"
              >
                {body}
              </a>
            ) : (
              <div className="flex items-center gap-3 px-3.5 py-2.5">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
