import { Check, X } from "lucide-react";
import type { ReactNode } from "react";
import { SizedImage } from "@/components/ui/SizedImage";
import { CmsCtaLink } from "@/features/cms/components/CmsCtaLink";
import type { CmsLink } from "@/features/cms/types/cmsHome.types";
import { resolveCmsLink } from "@/features/cms/utils/resolveCmsLink";
import type { Translator } from "@/lib/i18n/messages";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { D2HelpTopics } from "./D2HelpTopics";
import type { D2Link, D2Section } from "./sitePageSections";

/**
 * Design 2's sections (Website → Page designs): the designed site pages' photo header, figures,
 * cards, steps, links and call to action, drawn from the page's published sections. Colours and
 * sizes from Swiss Arabian's tokens (brands/swiss-arabian/theme.css, design2.css); logical CSS only.
 */

export function d2Href(link: D2Link | null | undefined): string | null {
  return resolveCmsLink(link as CmsLink | null | undefined);
}

function ArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      className="shrink-0 text-d2-copper rtl:-scale-x-100"
      fill="none"
      height="20"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.4"
      viewBox="0 0 24 24"
      width="20"
    >
      <path d="M4 12h16M14 6l6 6-6 6" />
    </svg>
  );
}

/** Text with its line breaks kept (CMS fields are plain text). */
function Lines({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\n+/)
        .map((line, index) => (index ? [<br key={index} />, line] : line))}
    </>
  );
}

export type D2HeroProps = {
  config: Extract<D2Section, { type: "PAGE_HERO" }>["config"];
  breadcrumb: { homeLabel: string; label: string; ariaLabel: string };
  /** Under the intro: live lines such as the opening hours. */
  children?: ReactNode;
};

/**
 * The photo banner: the breadcrumb on the page background above it, then the dark band with the
 * picture on the end side fading in, the eyebrow, title and intro.
 */
export function D2Hero({ config, breadcrumb, children }: D2HeroProps) {
  return (
    <>
      <nav
        aria-label={breadcrumb.ariaLabel}
        className="flex gap-2.5 d2-gutter py-4 text-label leading-5 text-d2-cocoa"
      >
        <LocaleLink
          className="text-d2-cocoa underline underline-offset-2 hover:text-d2-copper"
          href="/"
        >
          {breadcrumb.homeLabel}
        </LocaleLink>
        <span aria-hidden="true">/</span>
        <span className="text-d2-espresso">{breadcrumb.label}</span>
      </nav>
      <section className="relative flex flex-col overflow-hidden bg-(--hero) text-white [--hero-start:26%] [--hero:var(--color-d2-espresso)] lg:block lg:h-130">
        <SizedImage
          src={config.image}
          alt={config.imageAlt ?? ""}
          width={1440}
          sizes="(min-width: 1024px) 74vw, 100vw"
          loading="eager"
          fetchPriority="high"
          className="h-65 w-full object-cover object-[50%_45%] md:h-90 lg:absolute lg:inset-y-0 lg:start-(--hero-start) lg:h-full lg:w-[calc(100%-var(--hero-start))]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 hidden d2-hero-fade lg:block"
        />
        <div className="relative flex flex-col justify-end gap-8 px-5 pt-7 pb-15 md:pb-22 lg:absolute lg:inset-0 lg:d2-gutter lg:pt-8 lg:pb-26">
          <div className="flex max-w-110 flex-col gap-3.5 lg:max-w-[min(27.5rem,39%)]">
            {config.eyebrow ? (
              <p className="d2-eyebrow text-d2-gold-light">{config.eyebrow}</p>
            ) : null}
            <h1 className="text-d2-heading leading-9.5 font-light md:text-d2-hero md:leading-13">
              {config.title}
            </h1>
            {config.intro ? (
              <p className="text-d2-on-dark">
                <Lines text={config.intro} />
              </p>
            ) : null}
            {children}
          </div>
        </div>
      </section>
    </>
  );
}

function SectionHeading({
  eyebrow,
  heading,
  intro,
}: {
  eyebrow?: string | null;
  heading?: string | null;
  intro?: string | null;
}) {
  if (!eyebrow && !heading && !intro) return null;
  return (
    <div className="flex max-w-180 flex-col gap-2.5">
      {eyebrow ? <p className="d2-eyebrow text-d2-copper">{eyebrow}</p> : null}
      {heading ? (
        <h2 className="text-display-sm leading-8 font-normal text-balance md:text-display md:leading-10.5">
          {heading}
        </h2>
      ) : null}
      {intro ? (
        <p className="text-body-lg leading-6.75 text-d2-cocoa">
          <Lines text={intro} />
        </p>
      ) : null}
    </div>
  );
}

function FactCards({
  config,
}: {
  config: Extract<D2Section, { type: "FACT_CARDS" }>["config"];
}) {
  return (
    <section className="d2-gutter py-16 md:py-20">
      {config.heading ? <SectionHeading heading={config.heading} /> : null}
      <ul className="mt-8 grid grid-cols-1 overflow-hidden d2-card sm:grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
        {config.items.map((fact) => (
          <li
            key={fact.id}
            className="flex flex-col gap-1.5 border-d2-line p-6 not-last:border-b sm:not-last:border-e lg:not-last:border-b-0"
          >
            <p className="text-d2-figure leading-12 font-light text-d2-copper">
              {fact.figure}
            </p>
            <p className="text-title-sm leading-6.5 font-medium">
              {fact.label}
            </p>
            {fact.text ? (
              <p className="text-body leading-6 text-d2-cocoa">{fact.text}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

function InfoCards({
  config,
}: {
  config: Extract<D2Section, { type: "INFO_CARDS" }>["config"];
}) {
  const columns =
    config.columns === 3
      ? "md:grid-cols-2 lg:grid-cols-3"
      : config.columns === 2
        ? "md:grid-cols-2"
        : "";
  return (
    <section className="d2-gutter py-16 md:py-20">
      <SectionHeading
        eyebrow={config.eyebrow}
        heading={config.heading}
        intro={config.intro}
      />
      <ul className={`mt-8 grid grid-cols-1 gap-5 ${columns}`}>
        {config.items.map((card) => (
          <li key={card.id} className="flex flex-col gap-3 d2-card p-6 md:p-7">
            <h3 className="flex items-start gap-2.5 text-title-sm leading-6.5 font-medium">
              {card.mark === "yes" ? (
                <Check
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-d2-copper"
                />
              ) : card.mark === "no" ? (
                <X
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-d2-cocoa"
                />
              ) : null}
              <span>{card.title}</span>
            </h3>
            <p className="text-body-lg leading-6.75 text-d2-cocoa">
              <Lines text={card.body} />
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Steps({
  config,
}: {
  config: Extract<D2Section, { type: "STEPS" }>["config"];
}) {
  return (
    <section className="bg-d2-linen d2-gutter py-16 md:py-24">
      <SectionHeading
        eyebrow={config.eyebrow}
        heading={config.heading}
        intro={config.intro}
      />
      <ol className="mt-10 grid grid-cols-1 gap-8 md:auto-cols-fr md:grid-flow-col">
        {config.items.map((step, index) => (
          <li
            key={step.id}
            className="flex flex-col gap-2 border-t border-d2-line-sand pt-6"
          >
            <span
              aria-hidden="true"
              className="text-d2-numeral leading-none font-extralight text-d2-copper"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className="text-title leading-7 font-medium">{step.title}</h3>
            {step.body ? (
              <p className="text-body-lg leading-6.75 text-d2-cocoa">
                {step.body}
              </p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

export function D2LinkList({
  config,
}: {
  config: Extract<D2Section, { type: "LINK_CARDS" }>["config"];
}) {
  const links = config.items
    .map((item) => ({ ...item, href: d2Href(item.link) }))
    .filter((item): item is typeof item & { href: string } =>
      Boolean(item.href),
    );
  if (!links.length) return null;
  return (
    <section className="bg-d2-linen d2-gutter py-16 md:py-24">
      <div className="flex flex-wrap gap-x-18 gap-y-7">
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-2.5">
          {config.heading ? (
            <h2 className="text-display-sm leading-8 font-normal text-balance md:text-display md:leading-10.5">
              {config.heading}
            </h2>
          ) : null}
        </div>
        <div className="min-w-0 flex-[2_1_540px] border-b border-d2-line-sand">
          {links.map((item) => (
            <CmsCtaLink
              key={item.id}
              href={item.href}
              className="flex items-center justify-between gap-5 border-t border-d2-line-sand py-5.5 text-d2-espresso no-underline hover:text-d2-copper"
            >
              <span className="flex flex-col gap-0.5">
                <span className="text-title leading-7 font-medium">
                  {item.title}
                </span>
                {item.body ? (
                  <span className="text-d2-cocoa">{item.body}</span>
                ) : null}
              </span>
              <ArrowIcon />
            </CmsCtaLink>
          ))}
        </div>
      </div>
    </section>
  );
}

function CtaBand({
  config,
}: {
  config: Extract<D2Section, { type: "CTA_BAND" }>["config"];
}) {
  const href = d2Href(config.link);
  return (
    <section className="relative overflow-hidden bg-d2-copper text-white">
      <div
        aria-hidden="true"
        className="absolute inset-y-0 start-0 w-[min(18vw,160px)] opacity-20 d2-lattice"
      />
      <div className="relative flex flex-col gap-8 d2-gutter py-14 md:flex-row md:items-center md:justify-between md:py-18">
        <div className="flex max-w-150 flex-col gap-2.5">
          {config.eyebrow ? (
            <p className="d2-eyebrow text-d2-on-copper">{config.eyebrow}</p>
          ) : null}
          <h2 className="text-display-sm leading-8 font-normal md:text-display md:leading-10.5">
            {config.heading}
          </h2>
          {config.body ? (
            <p className="text-body-lg leading-6.75 text-d2-on-copper">
              {config.body}
            </p>
          ) : null}
        </div>
        {href ? (
          <CmsCtaLink
            href={href}
            className="d2-btn shrink-0 border-white bg-white text-d2-copper hover:bg-d2-ivory"
          >
            {config.ctaLabel}
          </CmsCtaLink>
        ) : null}
      </div>
    </section>
  );
}

function TextBlock({
  config,
}: {
  config: Extract<D2Section, { type: "TEXT_BLOCK" }>["config"];
}) {
  return (
    <section className="d2-gutter py-16 md:py-20">
      <SectionHeading heading={config.heading} />
      <div className="mt-5 max-w-180 text-body-lg leading-7 text-d2-cocoa">
        <Lines text={config.body} />
      </div>
    </section>
  );
}

/**
 * The page's sections after its header, in the order staff set. `whatsappUrl`: the market's
 * WhatsApp link (customer care settings), for the help topics' chat buttons.
 */
export function D2SectionList({
  sections,
  t,
  whatsappUrl,
}: {
  sections: D2Section[];
  t: Translator;
  whatsappUrl: string | null;
}) {
  return (
    <>
      {sections.map((section) => {
        switch (section.type) {
          case "PAGE_HERO":
            return null;
          case "FACT_CARDS":
            return <FactCards key={section.id} config={section.config} />;
          case "INFO_CARDS":
            return <InfoCards key={section.id} config={section.config} />;
          case "STEPS":
            return <Steps key={section.id} config={section.config} />;
          case "LINK_CARDS":
            return <D2LinkList key={section.id} config={section.config} />;
          case "CTA_BAND":
            return <CtaBand key={section.id} config={section.config} />;
          case "HELP_TOPICS":
            return (
              <D2HelpTopics
                key={section.id}
                heading={section.config.heading}
                topicsLabel={t("designPages.topics")}
                askOnWhatsApp={t("designPages.askOnWhatsApp")}
                whatsappUrl={whatsappUrl}
                topics={section.config.items.map((topic) => ({
                  id: topic.id,
                  label: topic.label,
                  text: topic.text,
                  ctaLabel: topic.ctaLabel,
                  href: d2Href(topic.link),
                  whatsappMessage: topic.whatsappMessage,
                }))}
              />
            );
          case "TEXT_BLOCK":
            return <TextBlock key={section.id} config={section.config} />;
        }
      })}
    </>
  );
}
