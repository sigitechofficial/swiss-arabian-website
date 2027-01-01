import { compactHeadingSize, readingHeadingSize } from "@/styles/headingSize";
import { tapArea } from "@/styles/tapArea";
import { Check, X } from "lucide-react";
import type { ReactNode } from "react";
import { SizedImage } from "@/components/ui/SizedImage";
import { CmsCtaLink } from "@/features/cms/components/CmsCtaLink";
import type { CmsLink } from "@/features/cms/types/cmsHome.types";
import { resolveCmsLink } from "@/features/cms/utils/resolveCmsLink";
import type { Translator } from "@/lib/i18n/messages";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { D2DeliveryEstimator } from "./D2DeliveryEstimator";
import type { D2EstimatorMethod } from "./estimatorMethod";
import { D2HelpTopics } from "./D2HelpTopics";
import {
  D2AfterSalesRules,
  D2PolicyText,
  type D2Rule,
} from "./D2PolicySections";
import type { D2Link, D2Section } from "./sitePageSections";
import { FormSection } from "@/features/website-forms/components/FormSection";

/**
 * Design 2's sections (Website → Page designs): the designed site pages' photo header, figures,
 * cards, steps, links and call to action, drawn from the page's published sections. Colours and
 * sizes from Swiss Arabian's tokens (brands/swiss-arabian/theme.css, design2.css); logical CSS only.
 */

export function d2Href(link: D2Link | null | undefined): string | null {
  return resolveCmsLink(link as CmsLink | null | undefined);
}

export function ArrowIcon() {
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
export function Lines({ text }: { text: string }) {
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
  /** A lower banner, for a page whose form should be in view on arrival. */
  compact?: boolean;
  /** A smaller title and intro (20px on phones, 24px from tablets): the policies, Contact and the Journal. */
  smallTitle?: boolean;
  /**
   * The photo on laptops only: on phones and tablets a low strip across the page cuts a tall
   * bottle at both ends, so the banner is title and intro (owner 2026-12-29): the policy pages.
   */
  laptopPhotoOnly?: boolean;
  /**
   * With `compact`: a square or upright photo of tall bottles (the Journal). On laptops it takes a
   * narrower part at the end side with a shorter fade, and it is cut from the top at every size, so
   * the low banner shows the tallest bottle's cap and label instead of a slice of its middle.
   */
  tallPhoto?: boolean;
  /** Nothing overlaps the banner's foot (no figures or tool under it): no room kept for one. */
  flatFoot?: boolean;
};

/** Home / page, on the page background above the banner. */
export function D2Breadcrumb({
  breadcrumb,
  small = false,
}: {
  breadcrumb: D2HeroProps["breadcrumb"];
  small?: boolean;
}) {
  return (
    <nav
      aria-label={breadcrumb.ariaLabel}
      className={`flex gap-2.5 d2-gutter leading-5 text-d2-cocoa ${small ? "py-3 text-caption" : "py-4 text-label"}`}
    >
      <LocaleLink
        className={`text-d2-cocoa underline underline-offset-2 hover:text-d2-copper ${tapArea}`}
        href="/"
      >
        {breadcrumb.homeLabel}
      </LocaleLink>
      <span aria-hidden="true">/</span>
      <span className="text-d2-espresso">{breadcrumb.label}</span>
    </nav>
  );
}

/**
 * The photo banner: the breadcrumb on the page background above it, then the dark band with the
 * picture on the end side fading in, the eyebrow, title and intro.
 */
export function D2Hero({
  config,
  breadcrumb,
  children,
  compact = false,
  smallTitle = false,
  laptopPhotoOnly = false,
  tallPhoto = false,
  flatFoot = false,
}: D2HeroProps) {
  return (
    <>
      <D2Breadcrumb breadcrumb={breadcrumb} small={smallTitle} />
      <section
        className={`relative flex flex-col overflow-hidden bg-(--hero) text-white [--hero:var(--color-d2-espresso)] lg:block ${compact ? `${tallPhoto ? "[--hero-start:62%] [--hero-fade:0.5]" : "[--hero-start:50%]"} ${smallTitle ? "lg:h-62" : "lg:h-70"}` : "[--hero-start:26%] lg:h-130"}`}
      >
        {config.image ? (
          <SizedImage
            src={config.image}
            alt={config.imageAlt ?? ""}
            width={1440}
            sizes="(min-width: 1024px) 74vw, 100vw"
            loading="eager"
            fetchPriority="high"
            className={`${laptopPhotoOnly ? "hidden lg:block" : compact ? "h-46 md:h-60" : "h-65 md:h-90"} w-full object-cover ${tallPhoto ? "object-[50%_15%] md:object-[50%_8%] lg:object-[50%_15%]" : "object-[50%_45%]"} lg:absolute lg:inset-y-0 lg:start-(--hero-start) lg:h-full lg:w-[calc(100%-var(--hero-start))]`}
          />
        ) : null}
        <div
          aria-hidden="true"
          className="absolute inset-0 hidden d2-hero-fade lg:block"
        />
        <div
          className={`relative flex flex-col justify-end gap-8 px-5 lg:absolute lg:inset-0 lg:d2-gutter ${compact ? (flatFoot ? "pt-5 pb-7 md:pb-10" : "pt-5 pb-12 md:pb-20") : "pt-7 pb-15 md:pb-22 lg:pt-8 lg:pb-26"}`}
        >
          <div className="flex items-center gap-4 md:gap-6">
            <div
              className={`flex min-w-0 flex-col ${laptopPhotoOnly ? "max-w-150 flex-1" : "max-w-110"} ${compact ? "gap-2 lg:max-w-[min(48rem,62%)]" : "gap-3.5 lg:max-w-[min(34rem,44%)]"}`}
            >
              {config.eyebrow ? (
                <p className="d2-eyebrow text-d2-gold-light">
                  {config.eyebrow}
                </p>
              ) : null}
              <h1
                className={
                  smallTitle
                    ? "text-title leading-7 font-light md:text-title-lg md:leading-8"
                    : "text-d2-heading leading-9.5 font-light md:text-d2-hero md:leading-13"
                }
              >
                {config.title}
              </h1>
              {config.intro ? (
                <p
                  className={`text-d2-on-dark ${smallTitle ? "text-label leading-5 md:text-body-sm md:leading-5.5" : ""}`}
                >
                  <Lines text={config.intro} />
                </p>
              ) : null}
              {children}
            </div>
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
  dense = false,
}: {
  eyebrow?: string | null;
  heading?: string | null;
  intro?: string | null;
  /** The compact heading of the small pages (Contact, Track): as the link list's. */
  dense?: boolean;
}) {
  if (!eyebrow && !heading && !intro) return null;
  return (
    <div className={`flex max-w-180 flex-col ${dense ? "gap-1" : "gap-2.5"}`}>
      {eyebrow ? <p className="d2-eyebrow text-d2-copper">{eyebrow}</p> : null}
      {heading ? (
        <h2 className={`${dense ? compactHeadingSize : `${readingHeadingSize} font-normal`} text-balance`}>
          {heading}
        </h2>
      ) : null}
      {intro ? (
        <p className={dense ? "text-label leading-5 text-d2-cocoa" : "text-body-lg leading-6.75 text-d2-cocoa"}>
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
  if (config.layout === "open") {
    return (
      <section className="d2-gutter py-8 md:py-10">
        {config.heading ? <SectionHeading heading={config.heading} /> : null}
        <ul
          className={`${config.heading ? "mt-8" : ""} grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none`}
        >
          {config.items.map((fact) => (
            <li
              key={fact.id}
              className="flex flex-col gap-2"
            >
              <p className="text-d2-figure leading-12 font-light whitespace-nowrap text-d2-copper">
                {fact.figure}
              </p>
              <p className="text-body-lg leading-6.75 text-d2-cocoa">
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
  return (
    <section className="d2-gutter py-16 md:py-20">
      {config.heading ? <SectionHeading heading={config.heading} /> : null}
      <ul className="mt-8 grid grid-cols-1 overflow-hidden d2-card sm:grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
        {config.items.map((fact) => (
          <li
            key={fact.id}
            className="flex flex-col gap-1.5 p-6"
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

/** An info card's text, with its link after it when the card has one ("… Track an order"). */
export function CardText({
  card,
  className,
}: {
  card: Extract<D2Section, { type: "INFO_CARDS" }>["config"]["items"][number];
  className: string;
}) {
  const href = card.linkLabel ? d2Href(card.link as D2Link | null) : null;
  return (
    <p className={className}>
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
    </p>
  );
}

function InfoList({
  config,
}: {
  config: Extract<D2Section, { type: "INFO_CARDS" }>["config"];
}) {
  return (
    <section className="d2-gutter py-8 md:py-10">
      <div className="flex flex-wrap items-start gap-x-18 gap-y-7">
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-2 d2-sticky-side">
          {config.numeral ? (
            <p
              aria-hidden="true"
              className="text-d2-figure leading-none font-light md:text-d2-numeral text-d2-copper"
            >
              {config.numeral}
            </p>
          ) : null}
          {config.eyebrow ? (
            <p className="d2-eyebrow text-d2-copper">{config.eyebrow}</p>
          ) : null}
          {config.heading ? (
            <h2 className={`${readingHeadingSize} font-normal text-balance`}>
              {config.heading}
            </h2>
          ) : null}
          {config.intro ? (
            <p className="text-body-lg leading-6.75 text-d2-cocoa">
              {config.intro}
            </p>
          ) : null}
        </div>
        <ul className="m-0 flex min-w-0 flex-[2_1_560px] list-none flex-col gap-5 p-0">
          {config.items.map((row) => (
            <li
              key={row.id}
              className="flex flex-wrap gap-x-8 gap-y-1.5"
            >
              <h3 className="flex-[1_1_220px] text-body-lg leading-6 font-medium">
                {row.title}
              </h3>
              <CardText
                card={row}
                className="min-w-0 flex-[1.7_1_340px] text-body leading-6 text-d2-cocoa"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function PicturePair({
  config,
}: {
  config: Extract<D2Section, { type: "PICTURE_PAIR" }>["config"];
}) {
  return (
    <section className="bg-d2-linen d2-gutter py-8 md:py-10">
      <div className="flex flex-col gap-12">
        <div className="flex flex-wrap gap-x-18 gap-y-5">
          <h2
            className={`flex-[1_1_380px] ${readingHeadingSize} font-normal text-balance`}
          >
            {config.heading}
          </h2>
          {config.body ? (
            <p className="flex-[1.3_1_460px] text-body-lg leading-6.75 text-d2-cocoa">
              <Lines text={config.body} />
            </p>
          ) : null}
        </div>
        <div className="grid grid-cols-1 gap-x-6 gap-y-6 md:grid-cols-2">
          {config.items.map((picture) => (
            <figure key={picture.id} className="m-0 flex flex-col gap-3">
              <SizedImage
                src={picture.image}
                alt={picture.imageAlt ?? ""}
                width={720}
                sizes="(min-width: 768px) 50vw, 100vw"
                className="aspect-16/10 w-full rounded-2xl object-cover"
              />
              <figcaption className="flex flex-col gap-1">
                {picture.eyebrow ? (
                  <span className="d2-eyebrow text-d2-copper">
                    {picture.eyebrow}
                  </span>
                ) : null}
                <span className="text-body-lg leading-6 font-medium">
                  {picture.caption}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function ImageWithText({
  config,
}: {
  config: Extract<D2Section, { type: "IMAGE_WITH_TEXT" }>["config"];
}) {
  const href = d2Href(config.link);
  return (
    <section className="d2-gutter py-8 md:py-10">
      <div className="flex flex-wrap items-center gap-x-18 gap-y-10">
        <SizedImage
          src={config.image}
          alt={config.altText ?? ""}
          width={720}
          sizes="(min-width: 1024px) 45vw, 100vw"
          className={`aspect-4/3 min-w-0 flex-[1_1_420px] rounded-2xl object-cover ${config.imagePosition === "right" ? "md:order-2" : ""}`}
        />
        <div className="flex min-w-0 flex-[1.1_1_460px] flex-col gap-3.5">
          {config.eyebrow ? (
            <p className="d2-eyebrow text-d2-copper">{config.eyebrow}</p>
          ) : null}
          <h2 className={`${readingHeadingSize} font-normal text-balance`}>
            {config.heading}
          </h2>
          {config.body ? (
            <p className="text-body-lg leading-6.75 text-d2-cocoa">
              <Lines text={config.body} />
            </p>
          ) : null}
          {href && config.ctaLabel ? (
            <CmsCtaLink
              href={href}
              className="d2-btn d2-btn-outline mt-2 self-start"
            >
              {config.ctaLabel}
            </CmsCtaLink>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/** Open columns on the linen band ("Good to know: Before and after we ship"). */
function InfoGrid({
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
    <section
      className={`d2-gutter ${config.layout === "columns" ? "py-8 md:py-10" : "bg-d2-linen py-8 md:py-10"}`}
    >
      <SectionHeading
        eyebrow={config.eyebrow}
        heading={config.heading}
        intro={config.intro}
      />
      <ul
        className={`${config.eyebrow || config.heading || config.intro ? "mt-10" : ""} grid grid-cols-1 gap-x-8 gap-y-10 ${columns}`}
      >
        {config.items.map((card) => (
          <li
            key={card.id}
            className="flex flex-col gap-2"
          >
            <h3 className="text-body-lg leading-6 font-medium">{card.title}</h3>
            <CardText
              card={card}
              className="text-body-lg leading-6.75 text-d2-cocoa"
            />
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
  if (config.layout === "list") return <InfoList config={config} />;
  if (config.layout === "grid" || config.layout === "columns")
    return <InfoGrid config={config} />;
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
            <h3 className="flex items-start gap-2.5 text-body-lg leading-6 font-medium">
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
            <CardText
              card={card}
              className="text-body-lg leading-6.75 text-d2-cocoa"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Steps({
  config,
  dense = false,
}: {
  config: Extract<D2Section, { type: "STEPS" }>["config"];
  /** Compact (Track, owner 2027-01-01): 32px at most above and below, smaller numbers and words. */
  dense?: boolean;
}) {
  return (
    <section className={`d2-gutter ${dense ? "py-7 md:py-8" : "py-8 md:py-10"}`}>
      <SectionHeading
        eyebrow={config.eyebrow}
        heading={config.heading}
        intro={config.intro}
        dense={dense}
      />
      <ol
        className={`grid grid-cols-1 md:auto-cols-fr md:grid-flow-col ${dense ? "mt-5 gap-5 md:gap-8" : "mt-10 gap-8"}`}
      >
        {config.items.map((step, index) => (
          <li
            key={step.id}
            className="flex flex-col gap-2"
          >
            <span
              aria-hidden="true"
              className={`leading-none font-light text-d2-copper ${dense ? "text-d2-figure" : "text-d2-figure md:text-d2-numeral"}`}
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className={dense ? "text-body leading-6 font-medium" : "text-body-lg leading-6 font-medium"}>{step.title}</h3>
            {step.body ? (
              <p className={dense ? "text-label leading-5 text-d2-cocoa" : "text-body-lg leading-6.75 text-d2-cocoa"}>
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
  dense = false,
}: {
  config: Extract<D2Section, { type: "LINK_CARDS" }>["config"];
  /** The list in smaller type and spacing (Contact us). */
  dense?: boolean;
}) {
  const links = config.items
    .map((item) => ({ ...item, href: d2Href(item.link) }))
    .filter((item): item is typeof item & { href: string } =>
      Boolean(item.href),
    );
  if (!links.length) return null;
  if (config.style === "grid") {
    return (
      <section className="d2-gutter py-16 md:py-20">
        <SectionHeading
          eyebrow={config.eyebrow}
          heading={config.heading}
          intro={config.intro}
        />
        <div className="mt-8 grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {links.map((item) => (
            <CmsCtaLink
              key={item.id}
              href={item.href}
              className="flex items-center justify-between gap-4 py-3 text-title-sm leading-6.5 text-d2-espresso no-underline hover:text-d2-copper"
            >
              <span>{item.title}</span>
              <ArrowIcon />
            </CmsCtaLink>
          ))}
        </div>
      </section>
    );
  }
  if (config.style === "dark") {
    return (
      <section className="bg-d2-linen d2-gutter py-8 md:py-10">
        <div className="flex flex-wrap items-start gap-x-18 gap-y-8">
          <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-2">
            {config.numeral ? (
              <p
                aria-hidden="true"
                className="text-d2-figure leading-none font-light md:text-d2-numeral text-d2-copper"
              >
                {config.numeral}
              </p>
            ) : null}
            {config.heading ? (
              <h2 className={`${readingHeadingSize} font-normal text-balance`}>
                {config.heading}
              </h2>
            ) : null}
            {config.intro ? (
              <p className="text-body-lg leading-6.75 text-d2-cocoa">
                {config.intro}
              </p>
            ) : null}
          </div>
          <div className="min-w-0 flex-[1.4_1_420px] rounded-2xl bg-d2-espresso px-6 py-4 text-white md:px-8">
            {/* The design opens the panel with its small line ("You can ask us to"). */}
            {config.eyebrow ? (
              <p className="d2-eyebrow pt-3 pb-1 text-d2-gold-light">
                {config.eyebrow}
              </p>
            ) : null}
            {links.map((item) => (
              <CmsCtaLink
                key={item.id}
                href={item.href}
                className="flex items-center justify-between gap-5 py-3 text-white no-underline hover:text-d2-gold-light"
              >
                <span className="flex flex-col gap-0.5">
                  <span className="text-title-sm leading-6.5">
                    {item.title}
                  </span>
                  {item.body ? (
                    <span className="text-body text-d2-on-dark">
                      {item.body}
                    </span>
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
  return (
    <section
      // Dense: 32px at most above and below (owner 2027-01-01).
      className={`bg-d2-linen d2-gutter ${dense ? "py-7 md:py-8" : "py-8 md:py-10"}`}
    >
      <div className={`flex flex-wrap gap-x-18 ${dense ? "gap-y-3" : "gap-y-7"}`}>
        <div
          className={`flex min-w-0 flex-[1_1_300px] flex-col ${dense ? "gap-1 md:pt-1.5" : "gap-2.5 md:pt-3"}`}
        >
          {config.eyebrow ? (
            <p className="d2-eyebrow text-d2-copper">{config.eyebrow}</p>
          ) : null}
          {config.heading ? (
            <h2
              className={`${dense ? compactHeadingSize : `${readingHeadingSize} font-normal`} text-balance`}
            >
              {config.heading}
            </h2>
          ) : null}
          {config.intro ? (
            <p
              className={`text-d2-cocoa ${dense ? "text-label leading-5" : "text-body-lg leading-6.75"}`}
            >
              {config.intro}
            </p>
          ) : null}
        </div>
        <div className="min-w-0 flex-[2_1_540px]">
          {links.map((item) => (
            <CmsCtaLink
              key={item.id}
              href={item.href}
              className={`flex items-center justify-between gap-5 text-d2-espresso no-underline hover:text-d2-copper ${dense ? "min-h-11 py-1.5" : "py-3"}`}
            >
              <span className="flex min-w-0 flex-col gap-0.5 wrap-anywhere">
                {/* Light and small (owner 2027-01-01: "feels heavy to the eyes"). */}
                <span
                  className={`font-normal ${dense ? "text-label leading-5" : "text-body leading-6"}`}
                >
                  {item.title}
                </span>
                {item.body ? (
                  <span
                    className={`text-d2-cocoa ${dense ? "text-caption leading-4.5" : "text-body-sm leading-5.5"}`}
                  >
                    {item.body}
                  </span>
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
  const secondHref = d2Href(config.secondaryLink);
  if (config.style === "card") {
    return (
      <section className="d2-gutter py-8 md:py-10">
        <div className="flex flex-wrap overflow-hidden d2-card">
          {config.image ? (
            <SizedImage
              src={config.image}
              alt={config.imageAlt ?? ""}
              width={720}
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="min-h-75 w-full min-w-0 flex-[1.2_1_420px] object-cover"
            />
          ) : null}
          <div className="flex min-w-0 flex-[1_1_380px] flex-col justify-center gap-4 px-8 py-12">
            {config.eyebrow ? (
              <p className="d2-eyebrow text-d2-copper">{config.eyebrow}</p>
            ) : null}
            <h2 className={`${readingHeadingSize} font-normal text-balance`}>
              {config.heading}
            </h2>
            {config.body ? (
              <p className="text-body-lg leading-6.75 text-d2-cocoa">
                <Lines text={config.body} />
              </p>
            ) : null}
            <div className="mt-2 flex flex-wrap gap-3">
              {href ? (
                <CmsCtaLink href={href} className="d2-btn d2-btn-primary">
                  {config.ctaLabel}
                </CmsCtaLink>
              ) : null}
              {secondHref && config.secondaryCtaLabel ? (
                <CmsCtaLink href={secondHref} className="d2-btn d2-btn-outline">
                  {config.secondaryCtaLabel}
                </CmsCtaLink>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    );
  }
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
          <h2 className={`${readingHeadingSize} font-normal`}>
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
 * The page's sections after its header, in the order staff set. From the market's own settings:
 * `whatsappUrl` (customer care) for the chat buttons, `rules` (After-sales, worded) for rule parts
 * and help topics, `delivery` (Shipping) for the estimator, `policyHtml` (Pages & policies) for the
 * policy's own text.
 */
export function D2SectionList({
  sections,
  t,
  whatsappUrl,
  rules = [],
  delivery = null,
  policyHtml = "",
  locale = "en",
  dense = false,
}: {
  sections: D2Section[];
  t: Translator;
  whatsappUrl: string | null;
  rules?: D2Rule[];
  delivery?: {
    methods: D2EstimatorMethod[];
    currencyCode: string | null;
    place?: string | null;
  } | null;
  policyHtml?: string;
  /** The page's language (letter case rules for policy titles). */
  locale?: string;
  /** Help topics, the delivery estimator and link lists in their compact form: policies and Contact. */
  dense?: boolean;
}) {
  const ruleText = (keys: string[]) =>
    keys
      .map((key) => rules.find((rule) => rule.key === key)?.text)
      .filter(Boolean)
      .join(" ");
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
            return <Steps key={section.id} config={section.config} dense={dense} />;
          case "LINK_CARDS":
            return (
              <D2LinkList
                key={section.id}
                config={section.config}
                dense={dense}
              />
            );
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
                dense={dense}
                topics={section.config.items.map((topic) => ({
                  id: topic.id,
                  label: topic.label,
                  eyebrow: topic.eyebrow,
                  title: topic.title,
                  // Words from the market's After-sales rules when the topic names them.
                  text: ruleText(topic.ruleKeys) || topic.text,
                  ctaLabel: topic.ctaLabel,
                  href: d2Href(topic.link),
                  whatsappMessage: topic.whatsappMessage,
                }))}
              />
            );
          case "TEXT_BLOCK":
            return <TextBlock key={section.id} config={section.config} />;
          case "WEBSITE_FORM":
            return <FormSection key={section.id} config={section.config} />;
          case "PICTURE_PAIR":
            return <PicturePair key={section.id} config={section.config} />;
          case "IMAGE_WITH_TEXT":
            return <ImageWithText key={section.id} config={section.config} />;
          case "AFTER_SALES_RULES":
            return (
              <D2AfterSalesRules
                key={section.id}
                config={section.config}
                rules={rules}
              />
            );
          case "POLICY_TEXT":
            return (
              <D2PolicyText
                key={section.id}
                config={section.config}
                html={policyHtml}
                t={t}
                locale={locale}
              />
            );
          case "DELIVERY_ESTIMATOR":
            return delivery?.methods.length ? (
              <D2DeliveryEstimator
                key={section.id}
                methods={delivery.methods}
                currencyCode={delivery.currencyCode}
                methodHeading={section.config.methodHeading}
                whenHeading={section.config.whenHeading}
                place={delivery.place ?? null}
                valueHeading={section.config.valueHeading}
                resultEyebrow={section.config.resultEyebrow}
                dense={dense}
              />
            ) : null;
        }
      })}
    </>
  );
}
