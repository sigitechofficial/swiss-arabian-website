"use client";

import { useMemo, useRef, type ReactNode } from "react";
import { SizedImage } from "@/components/ui/SizedImage";
import { fieldId } from "@/features/website-forms/components/FormFieldControl";
import { FormIcon } from "@/features/website-forms/components/FormIcon";
import {
  FormFailure,
  FormFilesGone,
  FormQuestions,
  FormSendButton,
  FormThanks,
  FormTrap,
} from "@/features/website-forms/components/FormParts";
import { useOpenForm, useOpenFormVoice } from "@/features/website-forms/hooks/useOpenForm";
import type { FormField, WebsiteForm } from "@/features/website-forms/types";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { fpBlocks, fpFields, fpMissing, fpNote, fpPage, fpSheet, fpTitle } from "@/styles/formPageChrome";
import { tapArea } from "@/styles/tapArea";
import type { D2Section } from "../sitePageSections";
import { firstSentence } from "./firstSentence";
import { useFitsScreen, useUnderChat } from "./useFormPlace";

type FormPageProps = {
  form: WebsiteForm;
  zoneCode: string;
  hero: Extract<D2Section, { type: "PAGE_HERO" }>["config"];
  /** Other sections staff published, drawn in their own look under everything. */
  others: ReactNode;
};

/** The long texts that come after a question with a free half line beside it: they take that half. */
function halfLineTexts(fields: readonly FormField[]): string[] {
  const found: string[] = [];
  let beside = false;
  for (const field of fields) {
    if (field.type === "LONG_TEXT" && beside) found.push(field.key);
    beside = field.type === "LONG_TEXT" ? false : !beside;
  }
  return found;
}

/**
 * "Join our team" and "Become a sales partner" with the form staff set in the admin (Website → Forms): the
 * whole form in one white card, with as few words as it can do with (owner, 2026-12-31: "Reduce text"):
 * the picture, the title and one sentence; one label a field; every question in one list, an optional one
 * says so in its label. The parts' introductions stay in the admin, not shown.
 */
export function OneCardFormPage({ form, zoneCode, hero, others }: FormPageProps) {
  const t = useShopCopy();
  const language = useShopLocale();
  const { state, steady } = useOpenForm(form, zoneCode, language);
  const { parts, consents, problems } = state;
  const questions = useMemo(() => parts.flatMap((part) => part.fields), [parts]);
  const fields = useMemo(() => [...questions, ...consents], [questions, consents]);
  const halfTexts = useMemo(() => new Set(halfLineTexts(questions)), [questions]);
  const wrong = fields.filter((field) => problems[field.key]);
  const missingText = wrong.length
    ? t(wrong.every((field) => problems[field.key] === "REQUIRED") ? "forms.short.missing" : "forms.problems", {
        count: wrong.length,
      })
    : "";
  const { panel, heading, failure, appeared, missing } = useOpenFormVoice(state, fields, missingText);
  const side = useRef<HTMLElement>(null);
  const fits = useFitsScreen(side);
  const underChat = useUnderChat(panel);
  const goToFirst = () => {
    const field = document.getElementById(fieldId(wrong[0].key));
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center" });
  };

  return (
    <div className={`${fpPage} tracking-normal`} data-plain-form data-form-under-chat={underChat || undefined}>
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

          <div ref={panel} className="min-w-0">
            {state.reference ? (
              <div className={fpSheet}>
                <FormThanks form={form} state={state} headingRef={heading} />
              </div>
            ) : (
              <form
                noValidate
                aria-label={t(`forms.railTitle.${form.key}`)}
                // The page is held still by useSteadyPage; the browser's own way would move it twice.
                className={`${fpBlocks} [overflow-anchor:none] ${fpSheet}`}
                onSubmit={(event) => {
                  event.preventDefault();
                  state.checkAndSend();
                }}
                {...steady}
              >
                {/* Answers that are back speak for themselves; a file that is not must be said. */}
                <FormFilesGone state={state} />
                <div className={fpFields}>
                  {parts.map((part) => (
                    // The groups' titles are heard, not seen: the questions say the same again (owner, 2026-12-31).
                    <div key={part.key} role="group" aria-labelledby={`form-part-${part.key}`} className="contents">
                      <h2 id={`form-part-${part.key}`} className="sr-only" dir="auto">
                        {part.title}
                      </h2>
                      <FormQuestions form={form} state={state} fields={part.fields} halfTexts={halfTexts} />
                    </div>
                  ))}
                </div>
                <section aria-label={t("forms.review.consent")} className="-mt-2.75">
                  <FormQuestions form={form} state={state} fields={consents} className="grid" />
                  <FormTrap state={state} />
                  <div className="mt-5 grid gap-4">
                    {missingText ? (
                      <button type="button" className={fpMissing} onClick={goToFirst}>
                        <FormIcon name="alert" className="size-4.5" />
                        {missingText}
                      </button>
                    ) : null}
                    <FormFailure state={state} failureRef={failure} />
                    <FormSendButton form={form} state={state} className="justify-self-start max-md:w-full md:min-w-52" />
                  </div>
                </section>
                <p ref={appeared} role="status" className="sr-only" />
                <p ref={missing} role="alert" className="sr-only" />
              </form>
            )}
          </div>
        </div>
      </div>
      {others}
    </div>
  );
}
