"use client";

import type { ReactNode } from "react";
import { SizedImage } from "@/components/ui/SizedImage";
import { CmsCtaLink } from "@/features/cms/components/CmsCtaLink";
import type { CmsLink } from "@/features/cms/types/cmsHome.types";
import { resolveCmsLink } from "@/features/cms/utils/resolveCmsLink";
import type { WebsiteForm } from "@/features/website-forms/types";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { fpEyebrow, fpHeading, fpNote, fpPageTitle, fpSmallHeading } from "@/styles/formPageChrome";
import { tapArea } from "@/styles/tapArea";
import type { D2Section } from "../sitePageSections";
import type { SmallSection } from "./smallSections";

type Hero = Extract<D2Section, { type: "PAGE_HERO" }>["config"];

export type FormPageProps = {
  form: WebsiteForm;
  zoneCode: string;
  hero: Hero;
  /** What stands beside or under the form: the facts, the steps after sending, the links. */
  small: SmallSection[];
  /** Other sections staff published, drawn in their own look under everything. */
  others: ReactNode;
};

export function FormPageTrail({ title, className = "" }: { title: string; className?: string }) {
  const t = useShopCopy();
  return (
    <nav aria-label={t("designPages.breadcrumb")} className={`flex gap-2 py-3 ${fpNote} ${className}`}>
      <LocaleLink className={`${tapArea} underline underline-offset-2 hover:text-d2-copper`} href="/">
        {t("home")}
      </LocaleLink>
      <span aria-hidden="true">/</span>
      <span className="text-d2-espresso"><bdi>{title}</bdi></span>
    </nav>
  );
}

export function FormPagePhoto({ hero, width, sizes, className }: { hero: Hero; width: number; sizes: string; className: string }) {
  return (
    <SizedImage
      src={hero.image}
      alt={hero.imageAlt ?? ""}
      width={width}
      sizes={sizes}
      loading="eager"
      fetchPriority="high"
      className={`object-cover ${className}`}
    />
  );
}

/* Staff's words may still be in another language than the page: <bdi> keeps their full stops in place. */

/** The page's name: eyebrow, title and one line. `dark`: on the photo band. */
export function FormPageTitle({ hero, dark = false }: { hero: Hero; dark?: boolean }) {
  return (
    <div className="min-w-0">
      {hero.eyebrow ? <p className={dark ? "text-label leading-5 font-medium text-d2-gold-light" : fpEyebrow}><bdi>{hero.eyebrow}</bdi></p> : null}
      <h1 className={fpPageTitle}><bdi>{hero.title}</bdi></h1>
      {hero.intro ? <p className={`mt-0.5 max-w-130 ${dark ? "text-d2-on-dark" : "text-d2-cocoa"}`}><bdi>{hero.intro}</bdi></p> : null}
    </div>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return <h2 className={`${fpHeading} mb-2`}><bdi>{children}</bdi></h2>;
}

/** Facts, steps and links in small type. `across`: side by side from tablets, else one under the other. */
export function FormPageExtras({ sections, across = false }: { sections: SmallSection[]; across?: boolean }) {
  const list = `m-0 grid list-none p-0 ${across ? "gap-x-6 gap-y-3 md:grid-cols-3" : "gap-x-6 gap-y-2.5 md:max-lg:grid-cols-3"}`;
  return sections.map((section) => {
    const { heading } = section.config;
    if (section.type === "FACT_CARDS") {
      return (
        <section key={section.id}>
          {heading ? <Heading>{heading}</Heading> : null}
          <ul className={list}>
            {section.config.items.map((fact) => (
              <li key={fact.id}>
                <p className={`${fpSmallHeading} text-copper`}><bdi>{fact.figure}</bdi></p>
                <div className={fpNote}>
                  <p><bdi>{fact.label}</bdi></p>
                  {fact.text ? <p><bdi>{fact.text}</bdi></p> : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      );
    }
    if (section.type === "STEPS") {
      return (
        <section key={section.id}>
          <Heading>{section.config.eyebrow ?? heading}</Heading>
          <ol className={list}>
            {section.config.items.map((step, index) => (
              <li key={step.id} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-2.5">
                <span aria-hidden="true" className="inline-flex size-7 items-center justify-center rounded-full bg-d2-linen text-label font-medium text-copper">
                  {index + 1}
                </span>
                <div className="pt-0.75">
                  <h3 className={fpSmallHeading}><bdi>{step.title}</bdi></h3>
                  {step.body ? <p className={fpNote}><bdi>{step.body}</bdi></p> : null}
                </div>
              </li>
            ))}
          </ol>
        </section>
      );
    }
    return (
      <section key={section.id}>
        {heading ? <Heading>{heading}</Heading> : null}
        <ul className={`m-0 grid list-none p-0 ${across ? "gap-x-6 gap-y-1 md:grid-cols-3" : "gap-y-1"}`}>
          {section.config.items.map((item) => (
            <li key={item.id}>
              <CmsCtaLink
                href={resolveCmsLink(item.link as CmsLink)}
                className="group flex min-h-11 items-center justify-between gap-3 py-1 text-d2-espresso no-underline"
              >
                <span className="min-w-0">
                  <span className={`block ${fpSmallHeading} group-hover:text-copper group-hover:underline group-hover:underline-offset-3`}>
                    <bdi>{item.title}</bdi>
                  </span>
                  {item.body ? <span className={`block ${fpNote}`}><bdi>{item.body}</bdi></span> : null}
                </span>
                <svg
                  viewBox="0 0 24 24"
                  className="size-4 shrink-0 text-copper rtl:-scale-x-100"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <path d="M4 12h16M14 6l6 6-6 6" />
                </svg>
              </CmsCtaLink>
            </li>
          ))}
        </ul>
      </section>
    );
  });
}
