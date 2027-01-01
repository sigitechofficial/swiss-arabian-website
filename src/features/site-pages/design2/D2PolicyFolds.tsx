import type { ReactNode } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { CmsCtaLink } from "@/features/cms/components/CmsCtaLink";
import type { Translator } from "@/lib/i18n/messages";
import { ArrowIcon, d2Href, D2SectionList } from "./D2Sections";
import {
  pickRules,
  readableTitle,
  splitPolicy,
  type D2Rule,
} from "./D2PolicySections";
import type { D2EstimatorMethod } from "./estimatorMethod";
import type { D2Link, D2Section } from "./sitePageSections";

/**
 * Design 2 policies, compact (owner 2026-12-29: "minimalist, all of our content, clean, less
 * scrollable"): each part of the page staff set becomes one card in a single reading column. A part
 * with a heading folds under it (all start folded: the page opens as a short list of headings), and
 * the side index lists them; a part without one stays open. No eyebrows (owner 2026-12-29). Every
 * word Design 1 and the long layout show is still here — folded text stays in the page, found by the
 * browser's search, which opens its card.
 */

export type D2Fold = {
  id: string;
  /** The card's heading (staff's words); none → the card is always open and not in the index. */
  title: string | null;
  body: ReactNode;
};

type Shared = {
  t: Translator;
  locale: string;
  rules: D2Rule[];
  policyHtml: string;
  whatsappUrl: string | null;
  delivery: {
    methods: D2EstimatorMethod[];
    currencyCode: string | null;
    place?: string | null;
  } | null;
};

const rowText = "text-body leading-6 text-d2-cocoa";
const rowTitle = "text-body leading-6 font-medium text-d2-espresso";

/**
 * The policy's own text inside a card, in the FAQ's sizes (owner 2027-01-01): 15px text on 24px lines,
 * its headings 15px; nothing heavier than medium (design2.css, medium-only).
 */
export const foldBodyClass = [
  "site-page-body",
  "[&_h2]:mt-5! [&_h2]:mb-1.5! [&_h2]:text-body! [&_h2]:leading-6! [&_h2]:font-normal! [&_h2]:text-d2-espresso! first:[&_h2]:mt-0!",
  "[&_h3]:mt-4! [&_h3]:mb-1! [&_h3]:text-body! [&_h3]:leading-6! [&_h3]:font-medium! [&_h3]:text-d2-espresso! first:[&_h3]:mt-0!",
  "[&_h4]:text-body! [&_h4]:font-medium!",
  "[&_p]:text-body! [&_p]:leading-6! [&_p]:text-d2-cocoa!",
  "[&_li]:text-body! [&_li]:leading-6! [&_li]:text-d2-cocoa!",
  "[&_a]:text-d2-copper! [&_a]:underline! [&_a]:underline-offset-2!",
  "[&_table]:w-full [&_table]:text-body [&_td]:border-d2-line [&_th]:border-d2-line",
].join(" ");

function Lines({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\n+/)
        .map((line, index) => (index ? [<br key={index} />, line] : line))}
    </>
  );
}

function Intro({ text }: { text: string | null | undefined }) {
  return text ? (
    <p className="mb-3 max-w-180 text-body leading-6 text-d2-cocoa">
      <Lines text={text} />
    </p>
  ) : null;
}

function Mark({ mark }: { mark: "yes" | "no" | "plain" | null }) {
  if (mark === "yes")
    return (
      <Check
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-d2-copper"
      />
    );
  if (mark === "no")
    return (
      <X
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-d2-cocoa"
      />
    );
  return null;
}

/** Titled rows two to a line on wide screens: a rule list, info cards, steps. */
function RowGrid({
  rows,
  numbered = false,
}: {
  rows: Array<{
    id: string;
    title: string | null;
    body?: ReactNode;
    mark?: "yes" | "no" | "plain" | null;
  }>;
  numbered?: boolean;
}) {
  const List = numbered ? "ol" : "ul";
  return (
    <List className="m-0 grid list-none grid-cols-1 gap-x-10 gap-y-4 p-0 md:grid-cols-2">
      {rows.map((row, index) => (
        <li
          key={row.id}
          className="flex items-start gap-3"
        >
          {numbered ? (
            <span
              aria-hidden="true"
              className="w-6 shrink-0 text-body leading-5 font-normal text-d2-copper"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
          ) : (
            <Mark mark={row.mark ?? null} />
          )}
          <div className="flex min-w-0 flex-col gap-0.5">
            {row.title ? <h3 className={rowTitle}>{row.title}</h3> : null}
            {row.body ? <div className={rowText}>{row.body}</div> : null}
          </div>
        </li>
      ))}
    </List>
  );
}

/** Rules with their ticks and crosses, two to a line on wide screens. */
function Checklist({
  items,
}: {
  items: Array<{ id: string; text: string; mark: D2Rule["mark"] }>;
}) {
  return (
    <ul className="m-0 grid list-none grid-cols-1 gap-x-10 gap-y-2.5 p-0 md:grid-cols-2">
      {items.map((item) => (
        <li
          key={item.id}
          className={`flex items-start gap-2.5 ${rowText}`}
        >
          {item.mark ? (
            <Mark mark={item.mark} />
          ) : (
            <span
              aria-hidden="true"
              className="mt-2 size-1.5 shrink-0 rounded-full bg-d2-copper"
            />
          )}
          <span>{item.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** Link tiles: where to go next (send a request, contact us, read the FAQs). */
function LinkTiles({
  items,
}: {
  items: Array<{
    id: string;
    title: string;
    body: string | null;
    href: string;
  }>;
}) {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <CmsCtaLink
          key={item.id}
          href={item.href}
          className="flex items-center justify-between gap-4 rounded-xl bg-d2-linen px-4 py-3 text-d2-espresso no-underline hover:text-d2-copper"
        >
          <span className="flex min-w-0 flex-col gap-0.5 wrap-anywhere">
            <span className={rowTitle}>{item.title}</span>
            {item.body ? (
              <span className="text-body leading-6 text-d2-cocoa">
                {item.body}
              </span>
            ) : null}
          </span>
          <ArrowIcon />
        </CmsCtaLink>
      ))}
    </div>
  );
}

/**
 * The policy's own text (Pages & policies) split at its headings, each topic folding on its own,
 * the opening text first as "Introduction". Text without headings is shown whole.
 */
type PolicyTopic = { id: string; title: string; html: string };

/** The policy text's topics in this part's range, the opening text first as "Introduction"; null when the text has no headings. */
function policyTopics(
  config: Extract<D2Section, { type: "POLICY_TEXT" }>["config"],
  html: string,
  locale: string,
  t: Translator,
): PolicyTopic[] | null {
  const split = splitPolicy(html);
  const ranged = Boolean(config.from || config.to);
  const intro = !config.from || config.from === 1 ? split.intro : "";
  const parts = split.parts
    .slice((config.from ?? 1) - 1, config.to ?? undefined)
    .map((part) => ({ ...part, title: readableTitle(part.title, locale) }));
  if (ranged && !parts.length) return [];
  if (!parts.length) return null;
  return intro
    ? [{ id: "introduction", title: t("designPages.policyIntroduction"), html: intro }, ...parts]
    : parts;
}

function PolicyTopicsFold({
  config,
  html,
  locale,
  t,
}: {
  config: Extract<D2Section, { type: "POLICY_TEXT" }>["config"];
  html: string;
  locale: string;
  t: Translator;
}) {
  const topics = policyTopics(config, html, locale, t);
  if (topics === null)
    return <div className={foldBodyClass} dangerouslySetInnerHTML={{ __html: html }} />;
  if (!topics.length) return null;
  // Inside a card that folds under its own heading: headings with their text, never a second level
  // of folds (owner 2027-01-01: "don't have accordions within accordions").
  return (
    <div className="flex flex-col gap-4 pb-2">
      {topics.map((part) => (
        <div key={part.id} className="flex flex-col gap-1">
          <h3 className="text-body leading-6 font-medium text-d2-espresso">{part.title}</h3>
          <div className={foldBodyClass} dangerouslySetInnerHTML={{ __html: part.html }} />
        </div>
      ))}
    </div>
  );
}

/**
 * One section of the page as a card's content, compact. Parts that are a tool of their own (help
 * topics, the delivery estimator, a picture) keep their own look inside the card.
 */
export function policyFolds(section: D2Section, shared: Shared): D2Fold[] {
  const fold = policyFold(section, shared);
  return Array.isArray(fold) ? fold : fold ? [fold] : [];
}

function policyFold(
  section: D2Section,
  shared: Shared,
): D2Fold | D2Fold[] | null {
  const { t, locale, rules, policyHtml } = shared;
  switch (section.type) {
    case "PAGE_HERO":
      return null;
    case "AFTER_SALES_RULES": {
      const picked = pickRules(section.config, rules);
      if (!picked.length) return null;
      const { config } = section;
      if (config.layout === "checklists") {
        // What we do and what we do not: each its own card, under its own heading ("We refund").
        const columns = [
          {
            id: "yes",
            heading: config.yesHeading,
            items: picked.filter(({ rule }) => rule.mark === "yes"),
          },
          // A cross only for what we do not do; a plain point for a rule that is neither.
          {
            id: "no",
            heading: config.noHeading,
            items: picked.filter(({ rule }) => rule.mark !== "yes"),
          },
        ].filter((column) => column.items.length);
        return columns.map((column, index) => ({
          id: `${section.id}-${column.id}`,
          title: column.heading ?? (index ? null : config.heading),
          body: (
            <>
              {index ? null : <Intro text={config.intro} />}
              <Checklist
                items={column.items.map(({ item, rule }) => ({
                  id: item.id,
                  text: rule.text,
                  mark: rule.mark,
                }))}
              />
            </>
          ),
        }));
      }
      return {
        id: section.id,
        title: config.heading,
        body: (
          <>
            <Intro text={config.intro} />
            <RowGrid
              rows={picked.map(({ item, rule }) => ({
                id: item.id,
                title: item.title,
                body: rule.text,
              }))}
            />
          </>
        ),
      };
    }
    case "INFO_CARDS": {
      const { config } = section;
      return {
        id: section.id,
        title: config.heading,
        body: (
          <>
            <Intro text={config.intro} />
            <RowGrid
              rows={config.items.map((card) => {
                const href = card.linkLabel
                  ? d2Href(card.link as D2Link | null)
                  : null;
                return {
                  id: card.id,
                  title: card.title,
                  mark: card.mark,
                  body: (
                    <>
                      <Lines text={card.body} />
                      {href ? (
                        <>
                          {" "}
                          <CmsCtaLink
                            href={href}
                            className="text-d2-copper underline underline-offset-2 hover:text-d2-copper-dark"
                          >
                            {card.linkLabel}
                          </CmsCtaLink>
                        </>
                      ) : null}
                    </>
                  ),
                };
              })}
            />
          </>
        ),
      };
    }
    case "STEPS":
      return {
        id: section.id,
        title: section.config.heading,
        body: (
          <>
            <Intro text={section.config.intro} />
            <RowGrid
              numbered
              rows={section.config.items.map((step) => ({
                id: step.id,
                title: step.title,
                body: step.body,
              }))}
            />
          </>
        ),
      };
    case "LINK_CARDS": {
      const items = section.config.items.flatMap((item) => {
        const href = d2Href(item.link);
        return href
          ? [{ id: item.id, title: item.title, body: item.body, href }]
          : [];
      });
      if (!items.length) return null;
      return {
        id: section.id,
        title: section.config.heading,
        body: (
          <>
            <Intro text={section.config.intro} />
            <LinkTiles items={items} />
          </>
        ),
      };
    }
    case "FACT_CARDS":
      return {
        id: section.id,
        title: section.config.heading,
        body: (
          <ul className="m-0 grid list-none grid-cols-1 gap-x-8 gap-y-4 p-0 sm:grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
            {section.config.items.map((fact) => (
              <li
                key={fact.id}
                className="flex flex-col gap-1"
              >
                <p
                  data-house-type
                  className="text-title leading-7 font-normal text-d2-copper"
                >
                  {fact.figure}
                </p>
                <p className={rowTitle}>{fact.label}</p>
                {fact.text ? <p className={rowText}>{fact.text}</p> : null}
              </li>
            ))}
          </ul>
        ),
      };
    case "TEXT_BLOCK":
      return {
        id: section.id,
        title: section.config.heading,
        body: (
          <p className="max-w-180 text-body leading-6.5 text-d2-cocoa">
            <Lines text={section.config.body} />
          </p>
        ),
      };
    case "POLICY_TEXT": {
      if (!policyHtml) return null;
      // The whole text under "Read the full policy" when staff set no heading of their own.
      const title =
        section.config.heading ??
        (section.config.layout === "panel"
          ? t("designPages.readFullPolicy")
          : null);
      if (!title) {
        // No heading of its own: each topic is a card of its own, one level of folds only.
        const topics = policyTopics(section.config, policyHtml, locale, t);
        if (topics === null)
          return {
            id: section.id,
            title: null,
            body: <div className={foldBodyClass} dangerouslySetInnerHTML={{ __html: policyHtml }} />,
          };
        return topics.map((part) => ({
          id: `${section.id}-${part.id}`,
          title: part.title,
          body: <div className={foldBodyClass} dangerouslySetInnerHTML={{ __html: part.html }} />,
        }));
      }
      const body = (
        <PolicyTopicsFold config={section.config} html={policyHtml} locale={locale} t={t} />
      );
      return { id: section.id, title, body };
    }
    default:
      // A tool or picture part: its own look, inside the reading column.
      return {
        id: section.id,
        title: null,
        body: (
          <div className="d2-fold-raw">
            <D2SectionList
              sections={[section]}
              t={t}
              whatsappUrl={shared.whatsappUrl}
              rules={rules}
              delivery={shared.delivery}
              policyHtml={policyHtml}
              locale={locale}
              dense
            />
          </div>
        ),
      };
  }
}

/** A card: folding under its heading (open when asked), or always open without one. */
export function D2FoldCard({
  fold,
  open = false,
}: {
  fold: D2Fold;
  open?: boolean;
}) {
  if (!fold.title) {
    return (
      <section
        id={`part-${fold.id}`}
        className="d2-card scroll-mt-(--d2-anchor-top) px-4 py-3 md:px-5"
      >
        {fold.body}
      </section>
    );
  }
  return (
    <details
      id={`part-${fold.id}`}
      open={open}
      className="group d2-card scroll-mt-(--d2-anchor-top)"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 px-4 py-2.5 md:px-5 [&::-webkit-details-marker]:hidden">
        <h2 className="min-w-0 text-body leading-6 font-normal text-d2-espresso">
          {fold.title}
        </h2>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.5}
          className="size-4 shrink-0 text-d2-copper transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <div className="px-4 pt-0.5 pb-4 md:px-5">{fold.body}</div>
    </details>
  );
}
