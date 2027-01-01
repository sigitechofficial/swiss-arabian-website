"use client";

import { useRef, type ReactNode } from "react";
import { SizedImage } from "@/components/ui/SizedImage";
import { FormCard } from "@/features/website-forms/components/FormCard";
import type { WebsiteForm } from "@/features/website-forms/types";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { fpNote, fpPage, fpTitle } from "@/styles/formPageChrome";
import { tapArea } from "@/styles/tapArea";
import type { D2Section } from "../sitePageSections";
import { firstSentence } from "./firstSentence";
import { useFitsScreen } from "./useFormPlace";

type FormPageProps = {
  form: WebsiteForm;
  zoneCode: string;
  hero: Extract<D2Section, { type: "PAGE_HERO" }>["config"];
  /** Other sections staff published, drawn in their own look under everything. */
  others: ReactNode;
};

/**
 * "Join our team" and "Become a sales partner" with the form staff set in the admin (Website → Forms):
 * the picture, the title and one sentence beside the form's card (owner, 2026-12-31).
 */
export function OneCardFormPage({ form, zoneCode, hero, others }: FormPageProps) {
  const t = useShopCopy();
  const language = useShopLocale();
  const side = useRef<HTMLElement>(null);
  const fits = useFitsScreen(side);

  return (
    <div className={`${fpPage} tracking-normal`}>
      <div className="d2-gutter">
        <nav aria-label={t("designPages.breadcrumb")} className={`mb-2.5 flex gap-2 py-3 ${fpNote}`}>
          <LocaleLink className={`${tapArea} underline underline-offset-2 hover:text-d2-copper`} href="/">
            {t("home")}
          </LocaleLink>
          <span aria-hidden="true">/</span>
          <span className="text-d2-espresso">
            <bdi>{hero.title}</bdi>
          </span>
        </nav>
        <div className="grid grid-cols-1 items-start gap-x-8 gap-y-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <header
            ref={side}
            data-fits={fits || undefined}
            className="top-[calc(var(--site-header-h,9.25rem)+1rem)] grid gap-5 lg:data-fits:sticky"
          >
            <SizedImage
              src={hero.image}
              alt={hero.imageAlt ?? ""}
              width={352}
              sizes="(min-width: 1024px) 352px, 100vw"
              loading="eager"
              fetchPriority="high"
              className="object-cover h-32 w-full rounded-2xl object-[50%_40%] md:h-48 lg:h-[clamp(8rem,calc(75vh-23rem),16.5rem)]"
            />
            {/* Staff's words may still be in another language than the page: <bdi> keeps their full stops in place. */}
            <div>
              <h1 className={fpTitle}>
                <bdi>{hero.title}</bdi>
              </h1>
              {hero.intro ? (
                <p className="mt-2 text-d2-cocoa">
                  <bdi>{firstSentence(hero.intro, language)}</bdi>
                </p>
              ) : null}
            </div>
          </header>

          <FormCard form={form} zoneCode={zoneCode} />
        </div>
      </div>
      {others}
    </div>
  );
}
