"use client";

import { Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { FaqContent } from "@/features/faq/utils/faqSections";
import type { SupportContact } from "@/features/support/api/supportContact.service";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { readableTitle } from "./readableTitle";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

/**
 * FAQ, Design 2: the market's own questions and answers (Pages & policies), all of them, with the
 * same search as Design 1 and topic pills that show one topic or all. Answers stay in the page
 * (details/summary) for search engines and the FAQPage data. Then the "still have a question" card.
 */
export function D2FaqView({
  content,
  contact,
  storeHref,
}: {
  content: FaqContent;
  /** The market's customer care channels (settings); a channel it lacks is left out. */
  contact: SupportContact | null;
  /** The store finder's address, when the site has one. */
  storeHref: string | null;
}) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const helpLinks = [
    contact?.whatsappUrl && contact.whatsapp
      ? {
          key: "whatsapp",
          title: t("designPages.askOnWhatsApp"),
          note: contact.hours ? `${contact.whatsapp} · ${contact.hours}` : contact.whatsapp,
          href: contact.whatsappUrl,
          external: true,
        }
      : null,
    contact?.emailUrl && contact.email
      ? { key: "email", title: t("designPages.sendEmail"), note: contact.email, href: contact.emailUrl, external: false }
      : null,
    storeHref ? { key: "store", title: t("designPages.findStore"), note: null, href: storeHref, external: false } : null,
    { key: "contact", title: t("contact"), note: t("support.intro"), href: "/contact", external: false },
  ].filter((link): link is NonNullable<typeof link> => Boolean(link));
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
                  title: readableTitle(section.title ?? "", locale),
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
                    {readableTitle(section.title, locale)}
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
                    // Searching opens every match; otherwise the first answer is open, as the design shows.
                    open={needle || (section.id === sections[0]?.id && item.id === section.items[0]?.id) ? true : undefined}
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
                      className="site-page-body pb-6 text-body-lg! leading-7! text-d2-cocoa! [&_p+p]:mt-3!"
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

      <section className="mt-8 bg-d2-linen d2-gutter py-16 md:py-24">
        <div className="flex flex-wrap gap-x-18 gap-y-7">
          <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-2.5">
            <p className="d2-eyebrow text-d2-copper">{t("faq.help.eyebrow")}</p>
            <h2 className="text-display-sm leading-8 font-normal text-balance md:text-display md:leading-10.5">
              {t("faq.help.title")}
            </h2>
          </div>
          <div className="min-w-0 flex-[2_1_540px] border-b border-d2-line-sand">
            {helpLinks.map((link) => {
              const row = "flex items-center justify-between gap-5 border-t border-d2-line-sand py-5.5 text-d2-espresso no-underline hover:text-d2-copper";
              const inner = (
                <>
                  <span className="flex flex-col gap-0.5">
                    <span className="text-title leading-7 font-medium">{link.title}</span>
                    {link.note ? <span className="text-d2-cocoa">{link.note}</span> : null}
                  </span>
                  <span aria-hidden="true" className="text-d2-copper rtl:-scale-x-100">
                    →
                  </span>
                </>
              );
              // Customer care links (WhatsApp, mail) as entered; site pages in the shopper's language.
              return link.href.startsWith("/") ? (
                <LocaleLink key={link.key} href={link.href} className={row}>
                  {inner}
                </LocaleLink>
              ) : (
                <a
                  key={link.key}
                  href={link.href}
                  {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className={row}
                >
                  {inner}
                </a>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
