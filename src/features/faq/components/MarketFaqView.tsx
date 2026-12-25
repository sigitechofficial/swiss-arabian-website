"use client";

import { CircleHelp, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { CheckoutStateShell } from "@/features/checkout/components/CheckoutStateShell";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { checkoutCtaGhost } from "@/styles/checkoutChrome";
import { surfaceCard, surfaceCardPad } from "@/styles/shopChrome";
import {
  pageHeroBadge,
  pageHeroCardTitle,
  pageHeroEyebrow,
  pageHeroHeader,
  pageHeroIntro,
  pageHeroTitle,
} from "@/styles/pageHeroChrome";
import type { FaqContent } from "../utils/faqSections";

/** Topic shortcuts: pills that jump to a topic. */
const topicPill =
  "inline-flex min-h-10 items-center rounded-full border border-[var(--line)] bg-white px-4 text-label font-medium text-[var(--ink)] no-underline transition-colors hover:border-copper hover:text-copper";

/**
 * `/faq` from the market's own FAQ page: its topics as cards of questions that open in place
 * (details/summary: no script needed, every answer stays in the page for search engines and the
 * FAQPage data), a search over all questions and answers, topic shortcuts, and a way to contact
 * customer care. The page's text is the market's (Pages & policies); the frame is the shop's.
 */
export function MarketFaqView({ title, intro, content }: { title: string; intro?: string; content: FaqContent }) {
  const t = useShopCopy();
  const [query, setQuery] = useState("");
  const needle = query.trim().toLocaleLowerCase();
  const sections = useMemo(
    () =>
      needle
        ? content.sections
            .map((section) => ({
              ...section,
              items: section.items.filter((item) => item.text.toLocaleLowerCase().includes(needle)),
            }))
            .filter((section) => section.items.length > 0)
        : content.sections,
    [content.sections, needle],
  );
  const titled = content.sections.filter((section) => section.title);

  return (
    <CheckoutStateShell current={title}>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 pt-2 pb-16 sm:pt-4">
        <header className={pageHeroHeader}>
          <span className={pageHeroBadge} aria-hidden="true">
            <CircleHelp strokeWidth={1.5} />
          </span>
          <h1 className={pageHeroTitle}>{title}</h1>
          {intro ? <p className={pageHeroIntro}>{intro}</p> : null}
        </header>

        {content.introHtml ? (
          <div className="site-page-body text-center" dangerouslySetInnerHTML={{ __html: content.introHtml }} />
        ) : null}

        <label className="relative block">
          <span className="sr-only">{t("faq.search.label")}</span>
          <Search
            aria-hidden="true"
            strokeWidth={1.5}
            className="pointer-events-none absolute inset-s-4 top-1/2 size-[18px] -translate-y-1/2 text-[var(--ink-2)]"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("faq.search.placeholder")}
            className="field-box field-text w-full ps-11! text-ellipsis"
          />
        </label>

        {!needle && titled.length > 1 ? (
          <nav aria-label={t("faq.topicsNav")}>
            <ul className="m-0 flex list-none flex-wrap justify-center gap-2 p-0">
              {titled.map((section) => (
                <li key={section.id}>
                  <a className={topicPill} href={`#${section.id}`}>
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        {sections.length ? (
          sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={section.title ? `${section.id}-title` : undefined}
              className={`${surfaceCard} scroll-mt-40 ${surfaceCardPad}`}
            >
              {section.title ? (
                <h2 id={`${section.id}-title`} className={`${pageHeroCardTitle} mb-2`}>
                  {section.title}
                </h2>
              ) : null}
              {section.introHtml && !needle ? (
                <div className="site-page-body mb-2" dangerouslySetInnerHTML={{ __html: section.introHtml }} />
              ) : null}
              <div className="divide-y divide-[var(--line)]">
                {section.items.map((item) => (
                  // While searching, the matching answers are open.
                  <details key={needle ? `${item.id}-found` : item.id} className="group" open={needle ? true : undefined}>
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-4 py-4 text-body-sm font-semibold leading-[1.45] text-[var(--ink)] marker:hidden [&::-webkit-details-marker]:hidden">
                      {/* The market's text may be in another language than the page (dir from its own text). */}
                      <span dir="auto" className="min-w-0 flex-1 text-start" dangerouslySetInnerHTML={{ __html: item.questionHtml }} />
                      <Plus
                        aria-hidden="true"
                        strokeWidth={1.5}
                        className="mt-0.5 size-5 shrink-0 text-copper transition-transform duration-200 group-open:rotate-45"
                      />
                    </summary>
                    <div dir="auto" className="site-page-body pb-5" dangerouslySetInnerHTML={{ __html: item.answerHtml }} />
                  </details>
                ))}
              </div>
            </section>
          ))
        ) : (
          <p role="status" className="m-0 py-6 text-center text-body-sm text-[var(--ink-2)]">
            {t("faq.noMatches")}
          </p>
        )}

        <section className={`${surfaceCard} mt-3 flex flex-col items-center gap-3 p-6 text-center sm:p-8`}>
          <p className={pageHeroEyebrow}>{t("faq.help.eyebrow")}</p>
          <h2 className="m-0 font-[family-name:var(--font-display)] text-[clamp(1.35rem,2.4vw,1.75rem)] font-normal text-[var(--ink)]">
            {t("faq.help.title")}
          </h2>
          <p className={`${pageHeroIntro} mt-0!`}>{t("faq.help.body")}</p>
          <LocaleLink href="/contact" className={`${checkoutCtaGhost} mt-2 w-auto! min-h-12! px-8`}>
            {t("contact")}
          </LocaleLink>
        </section>
      </div>
    </CheckoutStateShell>
  );
}
