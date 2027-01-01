import type { CSSProperties } from "react";
import { readingFontStack } from "@/fonts/readingFont";
import type { Translator } from "@/lib/i18n/messages";
import { SizedImage } from "@/components/ui/SizedImage";
import { CmsCtaLink } from "@/features/cms/components/CmsCtaLink";
import { CardText, D2Breadcrumb, D2SectionList, Lines, d2Href } from "./D2Sections";
import type { D2Section } from "./sitePageSections";

type Of<T extends D2Section["type"]> = Extract<D2Section, { type: T }>["config"];

/*
 * Our story, Design 2, in the owner's chosen layout (2027-01-01): a short photo banner with the
 * title on it, the beginning beside the founder's photo, the two worlds with their two pictures,
 * the promise in two columns and the store card. Small type (20px titles, 16px text), medium at
 * most, no borders, little space. Every word and picture comes from the page's sections (Website →
 * Pages); a text block right after the beginning is shown inside it ("Why the name"). The figures
 * strip is left out (it only repeated the banner and the sections); any other section is drawn the
 * shared Design 2 way.
 */
const heading = "text-title leading-7 font-normal text-balance text-d2-espresso max-[767px]:text-title-sm";
const text = "text-body leading-6 text-d2-cocoa";
const label = "text-caption leading-5 text-d2-copper";
const pill = "inline-flex h-10 items-center rounded-full px-5 text-label font-medium no-underline";

function StoryBanner({ config }: { config: Of<"PAGE_HERO"> }) {
  return (
    <section className="d2-gutter">
      <div className="relative h-55 overflow-hidden rounded-lg bg-d2-espresso md:h-65">
        <SizedImage
          src={config.image}
          alt={config.imageAlt ?? ""}
          width={1600}
          sizes="100vw"
          loading="eager"
          className="size-full object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/65 to-black/0" />
        <div className="absolute inset-x-5 bottom-5 max-w-130 text-white md:inset-x-8 md:bottom-7">
          <h1 className="text-title leading-7 font-normal md:text-title-lg md:leading-8">{config.title}</h1>
          {config.intro ? <p className="mt-1 text-body leading-6 text-white/85">{config.intro}</p> : null}
        </div>
      </div>
    </section>
  );
}

function StoryBeginning({ config, aside }: { config: Of<"IMAGE_WITH_TEXT">; aside: Of<"TEXT_BLOCK"> | null }) {
  const href = d2Href(config.link);
  return (
    <section className="d2-gutter py-8 md:py-10">
      <div className="grid items-center gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-10">
        <SizedImage
          src={config.image}
          alt={config.altText ?? ""}
          width={720}
          sizes="(min-width: 768px) 42vw, 100vw"
          className={`aspect-4/3 w-full rounded-lg object-cover md:aspect-5/4 ${config.imagePosition === "right" ? "md:order-2" : ""}`}
        />
        <div className="flex max-w-140 flex-col gap-2">
          {config.eyebrow ? <p className={label}>{config.eyebrow}</p> : null}
          <h2 className={heading}>{config.heading}</h2>
          {config.body ? (
            <p className={text}>
              <Lines text={config.body} />
            </p>
          ) : null}
          {aside ? (
            <>
              {aside.heading ? <h3 className="mt-3 text-body leading-6 font-medium">{aside.heading}</h3> : null}
              <p className={text}>
                <Lines text={aside.body} />
              </p>
            </>
          ) : null}
          {href && config.ctaLabel ? (
            <CmsCtaLink href={href} className={`${pill} mt-2 self-start bg-white text-d2-espresso`}>
              {config.ctaLabel}
            </CmsCtaLink>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function StoryPictures({ config }: { config: Of<"PICTURE_PAIR"> }) {
  return (
    <section className="bg-d2-linen d2-gutter py-8 md:py-10">
      <div className="flex flex-col gap-2 md:flex-row md:items-baseline md:gap-10">
        <h2 className={`${heading} md:w-5/12 md:flex-none`}>{config.heading}</h2>
        {config.body ? (
          <p className={`${text} max-w-140`}>
            <Lines text={config.body} />
          </p>
        ) : null}
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {config.items.map((picture) => (
          <figure key={picture.id} className="m-0 flex flex-col gap-2">
            <SizedImage
              src={picture.image}
              alt={picture.imageAlt ?? ""}
              width={720}
              sizes="(min-width: 768px) 50vw, 100vw"
              className="aspect-16/10 w-full rounded-lg object-cover"
            />
            <figcaption>
              {picture.eyebrow ? <span className={label}>{picture.eyebrow}</span> : null}
              <p className="text-body leading-6 font-medium text-d2-espresso">{picture.caption}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

function StoryPromise({ config }: { config: Of<"INFO_CARDS"> }) {
  return (
    <section className="d2-gutter py-8 md:py-10">
      {config.eyebrow ? <p className={`${label} mb-1`}>{config.eyebrow}</p> : null}
      {config.heading ? <h2 className={heading}>{config.heading}</h2> : null}
      {config.intro ? <p className={`${text} mt-2 max-w-140`}>{config.intro}</p> : null}
      <div className="mt-4 grid gap-5 md:grid-cols-2 md:gap-10">
        {config.items.map((item) => (
          <div key={item.id}>
            <h3 className="text-body leading-6 font-medium">{item.title}</h3>
            <CardText card={item} className={`${text} mt-1`} />
          </div>
        ))}
      </div>
    </section>
  );
}

function StoryVisit({ config }: { config: Of<"CTA_BAND"> }) {
  const href = d2Href(config.link);
  const secondHref = d2Href(config.secondaryLink);
  return (
    <section className="d2-gutter pt-2 pb-10">
      <div className={`grid overflow-hidden rounded-lg bg-white ${config.image ? "md:grid-cols-2" : ""}`}>
        {config.image ? (
          <SizedImage
            src={config.image}
            alt={config.imageAlt ?? ""}
            width={720}
            sizes="(min-width: 768px) 50vw, 100vw"
            className="aspect-16/10 w-full object-cover md:aspect-auto md:h-full"
          />
        ) : null}
        <div className="flex flex-col justify-center gap-2 p-6 md:p-8">
          {config.eyebrow ? <p className={label}>{config.eyebrow}</p> : null}
          <h2 className={heading}>{config.heading}</h2>
          {config.body ? (
            <p className={text}>
              <Lines text={config.body} />
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {href ? (
              <CmsCtaLink href={href} className={`${pill} bg-d2-copper text-white hover:bg-d2-copper-dark`}>
                {config.ctaLabel}
              </CmsCtaLink>
            ) : null}
            {secondHref && config.secondaryCtaLabel ? (
              <CmsCtaLink href={secondHref} className={`${pill} bg-d2-ivory text-d2-espresso hover:bg-d2-linen`}>
                {config.secondaryCtaLabel}
              </CmsCtaLink>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

export function D2StoryPage({
  t,
  sections,
  title,
}: {
  t: Translator;
  sections: D2Section[];
  title: string;
}) {
  const hero = sections.find((section) => section.type === "PAGE_HERO");
  if (!hero || hero.type !== "PAGE_HERO") return null;
  const body = sections.filter((section) => section !== hero && section.type !== "FACT_CARDS");

  const parts = [];
  for (let index = 0; index < body.length; index += 1) {
    const section = body[index];
    if (section.type === "IMAGE_WITH_TEXT") {
      const next = body[index + 1];
      const aside = next?.type === "TEXT_BLOCK" ? next.config : null;
      if (aside) index += 1;
      parts.push(<StoryBeginning key={section.id} config={section.config} aside={aside} />);
    } else if (section.type === "PICTURE_PAIR") {
      parts.push(<StoryPictures key={section.id} config={section.config} />);
    } else if (section.type === "INFO_CARDS") {
      parts.push(<StoryPromise key={section.id} config={section.config} />);
    } else if (section.type === "CTA_BAND") {
      parts.push(<StoryVisit key={section.id} config={section.config} />);
    } else {
      parts.push(<D2SectionList key={section.id} sections={[section]} t={t} whatsappUrl={null} />);
    }
  }

  return (
    <div
      // The whole page in the reading font, Outfit, as the FAQ and the policies (design2.css, d2-reading d2-reading-all).
      style={{ "--font-reading": readingFontStack } as CSSProperties}
      className="d2-reading d2-reading-all medium-only bg-d2-ivory text-body leading-6 text-d2-espresso"
    >
      <D2Breadcrumb
        small
        breadcrumb={{
          homeLabel: t("home"),
          label: hero.config.title || title,
          ariaLabel: t("designPages.breadcrumb"),
        }}
      />
      <StoryBanner config={hero.config} />
      {parts}
    </div>
  );
}
