"use client";

import { useMemo, useRef } from "react";
import { FormIcon } from "@/features/website-forms/components/FormIcon";
import {
  FormKept,
  FormKeptHere,
  FormNextButton,
  FormQuestions,
  FormThanks,
  FormTrap,
  FormTrouble,
} from "@/features/website-forms/components/FormParts";
import { useOpenForm, useOpenFormVoice } from "@/features/website-forms/hooks/useOpenForm";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { fpFieldsTwo, fpHeading, fpNote, fpPage, fpSheet } from "@/styles/formPageChrome";
import { FormPageExtras, FormPagePhoto, FormPageTitle, FormPageTrail, type FormPageProps } from "./FormPageParts";
import { useFitsScreen, useUnderChat } from "./useFormPlace";

/**
 * Option 1A: option 1 without steps (owner, 2026-12-31: "why they need to continue after every step?"):
 * the picture and the page's words at one side, every part an open white card at the other, its number a
 * tick once it is complete, and one button, Send, right under the consent.
 */
export function OpenCardsFormPage({ form, zoneCode, hero, small, others }: FormPageProps) {
  const t = useShopCopy();
  const { state, steady } = useOpenForm(form, zoneCode, useShopLocale());
  const { steps, consents, problems } = state;
  const fields = useMemo(() => [...steps.flatMap((part) => part.fields), ...consents], [steps, consents]);
  const wrong = fields.filter((field) => problems[field.key]);
  const missingText = wrong.length
    ? `${t("forms.problems", { count: wrong.length })}: ${wrong
        .map((field) => (field.type === "CONSENT" ? t("forms.review.consent") : field.label))
        .join(", ")}`
    : "";
  const { panel, heading, failure, appeared, missing } = useOpenFormVoice(state, fields, missingText);
  const side = useRef<HTMLDivElement>(null);
  const fits = useFitsScreen(side);
  const underChat = useUnderChat(panel);

  return (
    <div className={`${fpPage} tracking-normal`} data-quiet-form data-form-under-chat={underChat || undefined}>
      <div className="d2-gutter">
        <FormPageTrail title={hero.title} />
        <div className="grid grid-cols-1 items-start gap-x-8 gap-y-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <div
            ref={side}
            data-fits={fits || undefined}
            className="top-[calc(var(--site-header-h,9.25rem)+1rem)] max-lg:contents lg:grid lg:gap-4 lg:data-fits:sticky"
          >
            <header className="grid content-start gap-3 max-lg:order-1">
              {/* On a laptop with a low screen the picture gives way, so the column still fits. */}
              <FormPagePhoto
                hero={hero}
                width={352}
                sizes="(min-width: 1024px) 352px, 100vw"
                className="h-32 w-full rounded-2xl object-[50%_40%] md:h-48 lg:h-[clamp(8rem,calc(75vh-26.5rem),16.5rem)]"
              />
              <FormPageTitle hero={hero} />
            </header>
            <div className="grid content-start gap-5 max-lg:order-3">
              <FormPageExtras sections={small.filter((section) => section.type !== "LINK_CARDS")} />
            </div>
          </div>

          <div ref={panel} className="min-w-0 max-lg:order-2">
            {state.reference ? (
              <div className={fpSheet}>
                <FormThanks form={form} state={state} headingRef={heading} />
              </div>
            ) : (
              <form
                noValidate
                aria-label={t(`forms.railTitle.${form.key}`)}
                // The page is held still by useSteadyPage; the browser's own way would move it twice.
                className="grid grid-cols-1 gap-2 [overflow-anchor:none]"
                onSubmit={(event) => {
                  event.preventDefault();
                  state.sendAll();
                }}
                {...steady}
              >
                <FormKept state={state} />
                <p className={`${fpNote} px-4 pb-1 md:px-6`}>{t("forms.allNeeded")}</p>
                {steps.map((part, index) => {
                  const done = state.isFilled(part.key);
                  return (
                    <section key={part.key} className={`${fpSheet} pb-1 md:pb-3`}>
                      <div className="mb-3 flex gap-3">
                        <span
                          aria-hidden="true"
                          className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full text-label font-medium ${done ? "bg-copper text-white" : "bg-d2-linen text-copper"}`}
                        >
                          {done ? <FormIcon name="check" className="size-4" strokeWidth={1.8} /> : index + 1}
                        </span>
                        <div className="min-w-0">
                          <h2 className={fpHeading} dir="auto">
                            {done ? (
                              <>
                                <span aria-hidden="true">{part.title}</span>
                                <span className="sr-only">{t("forms.stepDone", { step: part.title })}</span>
                              </>
                            ) : (
                              part.title
                            )}
                          </h2>
                          {part.intro ? (
                            <p className="text-d2-cocoa" dir="auto">
                              {part.intro}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <FormQuestions form={form} state={state} fields={part.fields} className={fpFieldsTwo} />
                    </section>
                  );
                })}
                <section aria-label={t("forms.review.consent")} className={`${fpSheet} md:py-4`}>
                  <FormQuestions form={form} state={state} fields={consents} className="grid" />
                  <FormTrap state={state} />
                  <div className="mt-1 grid gap-2.5">
                    <FormTrouble state={state} wrong={wrong} failureRef={failure} />
                    <FormNextButton form={form} state={state} whole className="max-md:w-full md:min-w-52 md:justify-self-start" />
                  </div>
                </section>
                <FormKeptHere state={state} className="flex flex-wrap items-center gap-x-4 px-4 md:px-6" />
                <p ref={appeared} role="status" className="sr-only" />
                <p ref={missing} role="alert" className="sr-only" />
              </form>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-5 pt-5 md:pt-6">
          <FormPageExtras sections={small.filter((section) => section.type === "LINK_CARDS")} across />
        </div>
      </div>
      {others}
    </div>
  );
}
