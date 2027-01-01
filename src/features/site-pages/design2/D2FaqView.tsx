"use client";
import { ChevronDown, Mail, MapPin, MessageCircle, Search, Headphones } from "lucide-react";
import { useMemo, useState } from "react";
import type { FaqContent } from "@/features/faq/utils/faqSections";
import type { SupportContact } from "@/features/support/api/supportContact.service";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { readableTitle } from "./readableTitle";

/**
 * FAQ, Design 2, in the owner's chosen layout (2027-01-01): no photo banner; the title, its line and
 * the search on one row; the topics at the side with their counts (a row of pills on phones); each
 * question a white row that opens its answer in place (details/summary, so the answers stay in the
 * page for search engines and the FAQPage data); then small tiles for customer care. The market's own
 * questions and answers (Pages & policies); 16px text, medium at most, no borders.
 */
export function D2FaqView({
  title,
  intro,
  content,
  contact,
  storeHref,
}: {
  title: string;
  intro: string;
  content: FaqContent;
  contact: SupportContact | null;
  storeHref: string | null;
}) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const needle = query.trim().toLocaleLowerCase();
  const titled = content.sections.filter((section) => section.title);
  const total = content.sections.reduce((sum, section) => sum + section.items.length, 0);
  const sections = useMemo(
    () =>
      content.sections
        .filter((section) => !topic || section.id === topic)
        .map((section) => ({
          ...section,
          items: needle ? section.items.filter((item) => item.text.toLocaleLowerCase().includes(needle)) : section.items,
        }))
        .filter((section) => section.items.length > 0),
    [content.sections, needle, topic],
  );
  const help = [
    contact?.whatsappUrl && contact.whatsapp
      ? { key: "wa", icon: MessageCircle, title: t("designPages.askOnWhatsApp"), note: contact.hours ? `${contact.whatsapp} · ${contact.hours}` : contact.whatsapp, href: contact.whatsappUrl, external: true }
      : null,
    contact?.emailUrl && contact.email
      ? { key: "mail", icon: Mail, title: t("designPages.sendEmail"), note: contact.email, href: contact.emailUrl, external: false }
      : null,
    storeHref ? { key: "store", icon: MapPin, title: t("designPages.findStore"), note: t("designPages.findStoreNote"), href: storeHref, external: false } : null,
    { key: "contact", icon: Headphones, title: t("contact"), note: t("support.intro"), href: "/contact", external: false },
  ].filter((item): item is NonNullable<typeof item> => Boolean(item));

  const topicButton = (id: string | null, label: string, count: number) => (
    <button
      key={id ?? "all"}
      type="button"
      aria-pressed={topic === id}
      onClick={() => setTopic(id)}
      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-start text-body leading-6 text-d2-cocoa hover:bg-white aria-pressed:bg-white aria-pressed:text-d2-espresso max-md:w-auto max-md:shrink-0 max-md:rounded-full max-md:bg-white max-md:px-4 max-md:aria-pressed:bg-d2-espresso max-md:aria-pressed:text-white"
    >
      <span>{label}</span>
      <span className="text-caption text-d2-cocoa/70 max-md:hidden">{count}</span>
    </button>
  );

  return (
    <>
      {/* Header: title, one line, the search beside it. No photo. */}
      <section className="d2-gutter pt-2 pb-6 md:pb-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-10">
          <div className="max-w-140">
            <h1 className="text-title-lg leading-8 font-normal max-md:text-title max-md:leading-7">{title}</h1>
            {intro ? <p className="mt-1 text-body leading-6 text-d2-cocoa">{intro}</p> : null}
          </div>
          <label className="relative block w-full md:max-w-100">
            <span className="sr-only">{t("faq.search.label")}</span>
            <Search aria-hidden="true" strokeWidth={1.6} className="pointer-events-none absolute inset-s-4 top-1/2 size-4.5 -translate-y-1/2 text-d2-cocoa" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("designPages.faqSearch")}
              className="h-11 w-full rounded-full bg-white ps-11 pe-4 text-body text-d2-espresso outline-none placeholder:text-d2-placeholder focus-visible:ring-2 focus-visible:ring-d2-copper/40"
            />
          </label>
        </div>
      </section>

      {content.introHtml ? (
        <section className="d2-gutter pb-6">
          <div
            className="site-page-body max-w-180 text-body! leading-6! text-d2-cocoa!"
            dangerouslySetInnerHTML={{ __html: content.introHtml }}
          />
        </section>
      ) : null}

      {/* Topics at the side (a row of pills on phones), the questions beside them */}
      <section className="d2-gutter pb-10">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-[220px_minmax(0,1fr)] md:gap-10">
          {titled.length > 1 ? (
            <nav aria-label={t("faq.topics")} className="min-w-0 d2-sticky-side md:self-start">
              <div className="flex gap-2 overflow-x-auto pb-1 md:flex-col md:gap-0.5 md:overflow-visible md:pb-0">
                {topicButton(null, t("designPages.faqAll"), total)}
                {titled.map((section) => topicButton(section.id, readableTitle(section.title ?? "", locale), section.items.length))}
              </div>
            </nav>
          ) : null}

          <div className="flex min-w-0 flex-col gap-6">
            {sections.length ? (
              sections.map((section) => (
                <div key={section.id} id={section.id} className="flex flex-col gap-2">
                  {section.title ? (
                    <h2 className="px-1 text-caption leading-5 text-d2-copper">{readableTitle(section.title, locale)}</h2>
                  ) : null}
                  {section.introHtml && !needle ? (
                    <div
                      className="site-page-body px-1 pb-1 text-body! leading-6! text-d2-cocoa!"
                      dangerouslySetInnerHTML={{ __html: section.introHtml }}
                    />
                  ) : null}
                  <div className="flex flex-col gap-1.5">
                    {section.items.map((item) => (
                      <details key={needle ? `${item.id}-found` : item.id} open={needle ? true : undefined} className="group rounded-lg bg-white">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3.5 marker:hidden [&::-webkit-details-marker]:hidden">
                          <span dir="auto" className="min-w-0 flex-1 text-start text-body leading-6" dangerouslySetInnerHTML={{ __html: item.questionHtml }} />
                          <ChevronDown aria-hidden="true" strokeWidth={1.5} className="size-4.5 shrink-0 text-d2-cocoa transition-transform duration-200 group-open:rotate-180" />
                        </summary>
                        <div
                          dir="auto"
                          className="site-page-body px-4 pb-4 text-body! leading-6! text-d2-cocoa! [&_p+p]:mt-2!"
                          dangerouslySetInnerHTML={{ __html: item.answerHtml }}
                        />
                      </details>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <p role="status" className="rounded-lg bg-white px-4 py-6 text-center text-body text-d2-cocoa">
                {t("faq.noMatches")}
              </p>
            )}

            {/* Still need help: small tiles, one line each */}
            <div className="mt-4 flex flex-col gap-3">
              <h2 className="text-title leading-7 font-normal max-md:text-title-sm">{t("faq.help.title")}</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {help.map((item) => {
                  const Icon = item.icon;
                  const inner = (
                    <>
                      <Icon aria-hidden="true" strokeWidth={1.5} className="mt-0.5 size-4.5 shrink-0 text-d2-copper" />
                      <span className="flex min-w-0 flex-col wrap-anywhere">
                        <span className="text-body leading-6 font-medium text-d2-espresso">{item.title}</span>
                        <span className="text-caption leading-5 text-d2-cocoa">{item.note}</span>
                      </span>
                    </>
                  );
                  const cls = "flex items-start gap-3 rounded-lg bg-white px-4 py-3 no-underline hover:bg-d2-linen";
                  return item.href.startsWith("/") ? (
                    <LocaleLink key={item.key} href={item.href} className={cls}>{inner}</LocaleLink>
                  ) : (
                    <a key={item.key} href={item.href} className={cls} {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{inner}</a>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
