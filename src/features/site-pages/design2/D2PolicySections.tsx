import { readingHeadingSize } from "@/styles/headingSize";
import { Check, X } from "lucide-react";
import type { Translator } from "@/lib/i18n/messages";
import { D2PolicyTopics } from "./D2PolicyTopics";
import { readableTitle } from "./readableTitle";

export { readableTitle };
import type { D2Section } from "./sitePageSections";

/**
 * Design 2's policy parts: the market's after-sales rules (Admin → After-sales) in its own words
 * (as rows, or as what we do / do not with ticks and crosses), and the policy's own legal text (Pages & policies) read by topic, in numbered
 * groups, or behind "Read the full policy". Nothing here is typed twice: rules and legal text come
 * from their own admin screens.
 */

/** An after-sales rule as the market words it today, with its tick or cross. */
export type D2Rule = { key: string; text: string; mark: "yes" | "no" | null };

/** The policy text in Design 2's type: headings in the page's sizes, text in its reading size. */
export const policyBodyClass = [
  "site-page-body",
  "[&_h2]:mt-10! [&_h2]:mb-3! [&_h2]:text-title! [&_h2]:font-normal! [&_h2]:text-d2-espresso! first:[&_h2]:mt-0!",
  "[&_h3]:mt-7! [&_h3]:mb-2! [&_h3]:text-title-sm! [&_h3]:font-medium! [&_h3]:text-d2-espresso! first:[&_h3]:mt-0!",
  "[&_p]:text-body-lg! [&_p]:leading-7! [&_p]:text-d2-cocoa!",
  "[&_li]:text-body-lg! [&_li]:leading-7! [&_li]:text-d2-cocoa!",
  "[&_a]:text-d2-copper! [&_a]:underline! [&_a]:underline-offset-2!",
  "[&_table]:w-full [&_td]:border-d2-line [&_th]:border-d2-line",
].join(" ");

const HEADING = /<h([23])\b[^>]*>([\s\S]*?)<\/h\1>/gi;

function plainText(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Text pasted from Word or Shopify often marks a title as a bold run opening a paragraph
 * ("<p><b>ONLINE STORE TERMS</b><br>By agreeing…"). Without real headings, those become h3 so the
 * policy can still be read by topic. Text that has headings is left as it is.
 */
function withBoldTitles(html: string): string {
  if (/<h[23]\b/i.test(html)) return html;
  return html.replace(
    /<p\b([^>]*)>\s*<(b|strong)\b[^>]*>([^<]{2,120})<\/\2>\s*(?:<br\b[^>]*>)?/gi,
    (_match, attrs: string, _tag: string, title: string) => `<h3>${title.trim()}</h3><p${attrs}>`,
  );
}

/**
 * A piece of the text cut at its headings, with its boxes (`<div>`) whole: a box closing that
 * opened in an earlier piece is dropped, and one left open is closed. Text pasted from Shopify often
 * wraps its topics in boxes; without this, an unclosed box would swallow the topics after it.
 */
function balancedBoxes(html: string): string {
  let depth = 0;
  const kept = html.replace(/<(\/?)div\b[^>]*>/gi, (tag, closing: string) => {
    if (!closing) {
      depth += 1;
      return tag;
    }
    if (!depth) return "";
    depth -= 1;
    return tag;
  });
  return (kept + "</div>".repeat(depth)).trim();
}

/**
 * The policy split at its top headings (h2, or h3 when it has no h2): the text before the first
 * heading, then each heading with the text under it. Sanitised HTML in, sanitised HTML out.
 */
export function splitPolicy(source: string): { intro: string; parts: Array<{ id: string; title: string; html: string }> } {
  const html = withBoldTitles(source);
  const levels = [...html.matchAll(HEADING)].map((match) => match[1]);
  const level = levels.includes("2") ? "2" : levels.includes("3") ? "3" : null;
  if (!level) return { intro: html, parts: [] };
  const pattern = new RegExp(`<h${level}\\b[^>]*>([\\s\\S]*?)<\\/h${level}>`, "gi");
  const matches = [...html.matchAll(pattern)];
  const parts = matches
    .map((match, index) => {
      const start = (match.index ?? 0) + match[0].length;
      const end = matches[index + 1]?.index ?? html.length;
      return { id: `part-${index + 1}`, title: plainText(match[1]), html: balancedBoxes(html.slice(start, end)) };
    })
    .filter((part) => part.title);
  const intro = balancedBoxes(html.slice(0, matches[0]?.index ?? 0));
  // Empty boxes before the first heading are no opening text.
  return { intro: plainText(intro) || /<(img|table|iframe)\b/i.test(intro) ? intro : "", parts };
}

function ChecklistCards({
  heading,
  columns,
}: {
  heading?: string | null;
  columns: Array<{
    id: string;
    heading: string | null;
    items: Array<{ id: string; text: string; mark: "yes" | "no" | null }>;
  }>;
}) {
  const shown = columns.filter((column) => column.items.length);
  if (!shown.length) return null;
  return (
    <section className="d2-gutter py-16 md:py-20">
      {heading ? (
        <h2 className={`mb-8 ${readingHeadingSize} font-normal text-balance`}>{heading}</h2>
      ) : null}
      <div className={`grid grid-cols-1 gap-5 ${shown.length > 1 ? "md:grid-cols-2" : ""}`}>
        {shown.map((column) => (
          <div key={column.id} className="flex flex-col gap-5 d2-card p-6 md:p-8">
            {column.heading ? <h3 className="text-title leading-7 font-normal">{column.heading}</h3> : null}
            <ul className="flex flex-col">
              {column.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start gap-3 border-t border-d2-line py-3.5 text-body-lg leading-6.75 text-d2-cocoa"
                >
                  {item.mark === "yes" ? (
                    <Check aria-hidden="true" className="mt-1 size-5 shrink-0 text-d2-copper" />
                  ) : item.mark === "no" ? (
                    <X aria-hidden="true" className="mt-1 size-5 shrink-0 text-d2-cocoa" />
                  ) : (
                    <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-d2-copper" />
                  )}
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/** A numbered part: the big number and heading on the start side, rows of title and text beside it. */
export function D2NumberedRows({
  numeral,
  eyebrow,
  heading,
  intro,
  rows,
}: {
  numeral?: string | null;
  eyebrow?: string | null;
  heading?: string | null;
  intro?: string | null;
  rows: Array<{ id: string; title: string | null; body?: string; html?: string }>;
}) {
  if (!rows.length) return null;
  // A group right after another group (Privacy 01 then 02) starts closer, as in the design.
  return (
    <section className="d2-rows d2-gutter py-16 md:py-20 [.d2-rows+&]:pt-0 md:[.d2-rows+&]:pt-0">
      <div className="flex flex-wrap items-start gap-x-18 gap-y-7">
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-2 border-t border-d2-espresso pt-4.5 d2-sticky-side">
          {numeral ? (
            <p aria-hidden="true" className="text-d2-figure leading-none font-light md:text-d2-numeral text-d2-copper">
              {numeral}
            </p>
          ) : null}
          {eyebrow ? <p className="d2-eyebrow text-d2-copper">{eyebrow}</p> : null}
          {heading ? (
            <h2 className={`${readingHeadingSize} font-normal text-balance`}>{heading}</h2>
          ) : null}
          {intro ? <p className="text-body-lg leading-6.75 text-d2-cocoa">{intro}</p> : null}
        </div>
        <ul className="m-0 min-w-0 flex-[2_1_560px] list-none border-b border-d2-line p-0">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap gap-x-8 gap-y-1.5 border-t border-d2-line py-6">
              {row.title ? (
                <h3 className="flex-[1_1_200px] text-title-sm leading-6.5 font-medium">{row.title}</h3>
              ) : null}
              {row.html ? (
                <div
                  className={`min-w-0 flex-[1.7_1_340px] ${policyBodyClass}`}
                  dangerouslySetInnerHTML={{ __html: row.html }}
                />
              ) : (
                <p className="min-w-0 flex-[1.7_1_340px] text-body-lg leading-6.75 text-d2-cocoa">{row.body}</p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

type RulesConfig = Extract<D2Section, { type: "AFTER_SALES_RULES" }>["config"];

/** The rules a section names that the market has, in the section's order, each with its row. */
export function pickRules(config: RulesConfig, rules: D2Rule[]) {
  return config.items
    .map((item) => ({ item, rule: rules.find((rule) => rule.key === item.rule) }))
    .filter((entry): entry is { item: RulesConfig["items"][number]; rule: D2Rule } => Boolean(entry.rule));
}

/** The market's after-sales rules the section names, in the market's words (a rule it does not have is left out). */
export function D2AfterSalesRules({
  config,
  rules,
}: {
  config: Extract<D2Section, { type: "AFTER_SALES_RULES" }>["config"];
  rules: D2Rule[];
}) {
  const picked = pickRules(config, rules);
  if (!picked.length) return null;
  if (config.layout === "checklists") {
    return (
      <ChecklistCards
        heading={config.heading}
        columns={[
          {
            id: "yes",
            heading: config.yesHeading,
            items: picked
              .filter(({ rule }) => rule.mark === "yes")
              .map(({ item, rule }) => ({ id: item.id, text: rule.text, mark: rule.mark })),
          },
          {
            id: "no",
            heading: config.noHeading,
            // A cross only for what we do not do; a plain point for a rule that is neither.
            items: picked
              .filter(({ rule }) => rule.mark !== "yes")
              .map(({ item, rule }) => ({ id: item.id, text: rule.text, mark: rule.mark })),
          },
        ]}
      />
    );
  }
  return (
    <D2NumberedRows
      numeral={config.numeral}
      eyebrow={config.eyebrow}
      heading={config.heading}
      intro={config.intro}
      rows={picked.map(({ item, rule }) => ({ id: item.id, title: item.title, body: rule.text }))}
    />
  );
}

/** The policy's own legal text (Pages & policies): by topic, in numbered groups, or behind "Read the full policy". */
export function D2PolicyText({
  config,
  html,
  t,
  locale,
}: {
  config: Extract<D2Section, { type: "POLICY_TEXT" }>["config"];
  html: string;
  t: Translator;
  locale: string;
}) {
  if (!html) return null;
  const split = splitPolicy(html);
  const ranged = Boolean(config.from || config.to);
  // A range shows only its topics (one part of the text per section); the opening text goes with the first.
  const intro = !config.from || config.from === 1 ? split.intro : "";
  const parts = split.parts
    .slice((config.from ?? 1) - 1, config.to ?? undefined)
    .map((part) => ({ ...part, title: readableTitle(part.title, locale) }));
  if (ranged && !parts.length) return null;
  if (config.layout === "columns" && parts.length) {
    return (
      <section className="d2-gutter py-16 md:py-20">
        {config.heading ? (
          <h2 className={`mb-8 ${readingHeadingSize} font-normal`}>{config.heading}</h2>
        ) : null}
        <div className="grid grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
          {parts.map((part) => (
            <div key={part.id} className="flex flex-col gap-2 border-t border-d2-line pt-6">
              <h3 className="text-title leading-7 font-medium">{part.title}</h3>
              <div className={policyBodyClass} dangerouslySetInnerHTML={{ __html: part.html }} />
            </div>
          ))}
        </div>
      </section>
    );
  }
  if (config.layout === "topics" && parts.length > 1) {
    return (
      <section className="d2-gutter py-16 md:py-20">
        {config.heading ? (
          <h2 className={`mb-8 ${readingHeadingSize} font-normal`}>{config.heading}</h2>
        ) : null}
        <D2PolicyTopics
          topics={intro ? [{ id: "introduction", title: t("designPages.policyIntroduction"), html: intro }, ...parts] : parts}
          bodyClassName={policyBodyClass}
        />
      </section>
    );
  }
  if (config.layout === "groups" && parts.length > (ranged ? 0 : 1) && !parts.some((part) => splitPolicy(part.html).parts.length)) {
    // One level of headings: one numbered block of titled rows.
    return (
      <>
        {intro ? (
          <section className="d2-gutter pt-16">
            <div className={`${policyBodyClass} max-w-180`} dangerouslySetInnerHTML={{ __html: intro }} />
          </section>
        ) : null}
        <D2NumberedRows
          numeral={config.numeral ?? "01"}
          heading={config.heading}
          rows={parts.map((part) => ({ id: part.id, title: part.title, html: part.html }))}
        />
      </>
    );
  }
  if (config.layout === "groups" && parts.length > 1) {
    return (
      <>
        {intro ? (
          <section className="d2-gutter pt-16">
            <div className={`${policyBodyClass} max-w-180`} dangerouslySetInnerHTML={{ __html: intro }} />
          </section>
        ) : null}
        {parts.map((part, index) => {
          const inner = splitPolicy(part.html);
          return (
            <D2NumberedRows
              key={part.id}
              numeral={String(index + 1).padStart(2, "0")}
              heading={part.title}
              rows={
                inner.parts.length
                  ? [
                      ...(inner.intro ? [{ id: "intro", title: null, html: inner.intro }] : []),
                      ...inner.parts.map((row) => ({ id: row.id, title: readableTitle(row.title, locale), html: row.html })),
                    ]
                  : [{ id: "text", title: null, html: part.html }]
              }
            />
          );
        })}
      </>
    );
  }
  return (
    <section className="d2-gutter py-12 md:py-16">
      <details className="group d2-card">
        <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 text-title leading-7 font-medium md:px-12 [&::-webkit-details-marker]:hidden">
          {config.heading || t("designPages.readFullPolicy")}
          <span aria-hidden="true" className="text-d2-copper transition-transform group-open:rotate-45">
            +
          </span>
        </summary>
        <div className={`${policyBodyClass} border-t border-d2-line px-6 py-8 md:px-12 md:py-10`} dangerouslySetInnerHTML={{ __html: html }} />
      </details>
    </section>
  );
}
