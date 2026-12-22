"use client";

import { Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { FaqContent } from "@/features/faq/utils/faqSections";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

/**
 * FAQ, Design 2: the market's own questions and answers (Pages & policies), all of them, with the
 * same search as Design 1 and topic pills that show one topic or all. Answers stay in the page
 * (details/summary) for search engines and the FAQPage data. Then the "still have a question" card.
 */
export function D2FaqView({ content }: { content: FaqContent }) {
  const t = useShopCopy();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const needle = query.trim().toLocaleLowerCase();
  const titled = content.sections.filter((section) => section.title);
  const sections = useMemo(
    () =>
      content.sections
        .filter((section) => !topic || section.id === topic)
        .map((section) => ({
          ...section,
          items: needle
            ? section.items.filter((item) =>
                item.text.toLocaleLowerCase().includes(needle),
              )
            : section.items,
        }))
        .filter((section) => section.items.length > 0),
    [content.sections, needle, topic],
  );

  return (
    <>
      <section className="d2-gutter">
        <div className="relative -mt-7 flex flex-col gap-6 d2-card px-5 py-6 md:-mt-14 md:p-8">
          <h2 className="text-title-sm leading-6.5 font-medium md:text-title md:leading-7">
            {t("designPages.faqHeading")}
          </h2>
          <label className="relative block">
            <span className="sr-only">{t("faq.search.label")}</span>
            <Search
              aria-hidden="true"
              strokeWidth={1.6}
              className="pointer-events-none absolute inset-s-4.5 top-1/2 size-5 -translate-y-1/2 text-d2-copper"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("faq.search.placeholder")}
              className="h-14 w-full rounded-full border border-d2-line-strong bg-white ps-13 pe-4 text-body-lg text-d2-espresso placeholder:text-d2-placeholder"
            />
          </label>
          {titled.length > 1 ? (
            <div
              aria-label={t("faq.topics")}
              className="flex flex-wrap gap-2.5"
              role="group"
            >
              {[
                { id: null, title: t("designPages.faqAll") },
                ...titled.map((section) => ({
                  id: section.id,
                  title: section.title,
                })),
              ].map((pill) => (
                <button
                  key={pill.id ?? "all"}
                  type="button"
                  aria-pressed={topic === pill.id}
                  onClick={() => setTopic(pill.id)}
                  className="inline-flex min-h-11.5 cursor-pointer items-center justify-center rounded-full border border-d2-line-strong bg-white px-5 py-2 text-center text-body leading-5.5 text-d2-espresso hover:border-d2-espresso aria-pressed:border-d2-espresso aria-pressed:bg-d2-espresso aria-pressed:text-white"
                >
                  {pill.title}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      {content.introHtml ? (
        <section className="d2-gutter pt-12">
          <div
            className="site-page-body max-w-180 text-body-lg! text-d2-cocoa!"
            dangerouslySetInnerHTML={{ __html: content.introHtml }}
          />
        </section>
      ) : null}

      <section className="flex flex-col gap-18 d2-gutter py-16 md:py-24">
        {sections.length ? (
          sections.map((section) => (
            <div
              key={section.id}
              id={section.id}
              className="flex scroll-mt-40 flex-wrap items-start gap-x-18 gap-y-6"
            >
              <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1 border-t border-d2-espresso pt-4.5 md:sticky md:top-8">
                {section.title ? (
                  <h2 className="text-display-sm leading-8 font-normal text-balance md:text-display md:leading-10.5">
                    {section.title}
                  </h2>
                ) : null}
                <p className="text-body-lg leading-6.75 text-d2-cocoa">
                  {t("designPages.faqCount", { count: section.items.length })}
                </p>
              </div>
              <div className="min-w-0 flex-[2.4_1_560px] border-b border-d2-line">
                {section.introHtml && !needle ? (
                  <div
                    className="site-page-body border-t border-d2-line py-5 text-d2-cocoa!"
                    dangerouslySetInnerHTML={{ __html: section.introHtml }}
                  />
                ) : null}
                {section.items.map((item) => (
                  <details
                    key={needle ? `${item.id}-found` : item.id}
                    className="group border-t border-d2-line"
                    open={needle ? true : undefined}
                  >
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-5 py-5.5 marker:hidden [&::-webkit-details-marker]:hidden">
                      <span
                        dir="auto"
                        className="min-w-0 flex-1 text-start text-title-sm leading-6.5 font-medium"
                        dangerouslySetInnerHTML={{ __html: item.questionHtml }}
                      />
                      <Plus
                        aria-hidden="true"
                        strokeWidth={1.4}
                        className="mt-0.5 size-5 shrink-0 text-d2-copper transition-transform duration-200 group-open:rotate-45"
                      />
                    </summary>
                    <div
                      dir="auto"
                      className="site-page-body pb-6 text-body-lg! leading-7! text-d2-cocoa!"
                      dangerouslySetInnerHTML={{ __html: item.answerHtml }}
                    />
                  </details>
                ))}
              </div>
            </div>
          ))
        ) : (
          <p
            role="status"
            className="py-6 text-center text-body-lg text-d2-cocoa"
          >
            {t("faq.noMatches")}
          </p>
        )}
      </section>

      <section className="d2-gutter pb-16 md:pb-24">
        <div className="flex flex-col items-center gap-3 d2-card px-6 py-12 text-center">
          <p className="d2-eyebrow text-d2-copper">{t("faq.help.eyebrow")}</p>
          <h2 className="text-display-sm leading-8 font-normal md:text-display md:leading-10.5">
            {t("faq.help.title")}
          </h2>
          <p className="max-w-150 text-body-lg leading-6.75 text-d2-cocoa">
            {t("faq.help.body")}
          </p>
          <LocaleLink href="/contact" className="d2-btn d2-btn-primary mt-2">
            {t("contact")}
          </LocaleLink>
        </div>
      </section>
    </>
  );
}
