"use client";

import { useRef } from "react";
import {
  FormAnswers,
  FormKept,
  FormKeptHere,
  FormNextButton,
  FormQuestions,
  FormThanks,
  FormTrap,
  FormTrouble,
} from "@/features/website-forms/components/FormParts";
import { useFormAttention } from "@/features/website-forms/hooks/useFormAttention";
import { useStickyActions } from "@/features/website-forms/hooks/useStickyActions";
import { useWebsiteForm } from "@/features/website-forms/hooks/useWebsiteForm";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { fpBack, fpEyebrow, fpFields, fpHeading, fpLink, fpNote, fpPage, fpSheet, fpSmallHeading } from "@/styles/formPageChrome";
import { FormPageExtras, FormPagePhoto, FormPageTitle, FormPageTrail, type FormPageProps } from "./FormPageParts";

/**
 * Option 2: a low photo band, then one narrow column in the middle with one short step at a time and a
 * last step to read the answers through. One question a line, so nothing is missed on any screen.
 */
export function StepFormPage({ form, zoneCode, hero, small, others }: FormPageProps) {
  const t = useShopCopy();
  const state = useWebsiteForm({ form, zoneCode, language: useShopLocale() });
  const { step, stepKeys, stepKey, problems } = state;
  const at = stepKeys.indexOf(stepKey);
  const shown = step ? step.fields : state.consents;
  const wrong = shown.filter((field) => problems[field.key]);
  const { panel, heading, failure } = useFormAttention(state.attention, wrong[0]?.key);
  const actions = useRef<HTMLDivElement>(null);
  useStickyActions(panel, actions, !state.reference);

  return (
    <div className={fpPage} data-quiet-form>
      <div className="d2-gutter">
        <FormPageTrail title={hero.title} />
      </div>
      <header className="relative overflow-hidden bg-(--hero) text-white [--hero-start:55%] [--hero:var(--color-d2-espresso)]">
        <FormPagePhoto
          hero={hero}
          width={640}
          sizes="45vw"
          // Tablets and laptops only: a strip on a phone cuts people and bottles in half (as on the policy pages).
          className="absolute inset-y-0 end-0 hidden h-full w-[45%] object-[50%_40%] md:block"
        />
        <div aria-hidden="true" className="absolute inset-0 hidden d2-hero-fade md:block" />
        <div className="relative d2-gutter max-md:py-4 md:flex md:h-40 md:items-center">
          <div className="md:max-w-[55%]">
            <FormPageTitle hero={hero} dark />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-152 px-5 pt-4 md:pt-6">
        <div ref={panel} className={`${fpSheet} max-md:pb-0`}>
          {state.reference ? (
            <FormThanks form={form} state={state} headingRef={heading} className="items-center text-center max-md:pb-4" />
          ) : (
            <form
              noValidate
              aria-label={t(`forms.railTitle.${form.key}`)}
              onSubmit={(event) => {
                event.preventDefault();
                state.proceed();
              }}
            >
              <div className="flex items-center justify-between gap-4">
                <p id="form-step" className={fpEyebrow}>
                  {t("forms.step", { step: at + 1, total: stepKeys.length })}
                </p>
                <div className="flex w-32 gap-1 md:w-44" aria-hidden="true">
                  {stepKeys.map((key, index) => (
                    <span key={key} className={`h-1 flex-1 rounded-full ${index <= at ? "bg-copper" : "bg-d2-linen"}`} />
                  ))}
                </div>
              </div>
              <h2 ref={heading} tabIndex={-1} aria-describedby="form-step" className={`${fpHeading} mt-1.5`} dir="auto">
                {step ? step.title : t("forms.review.title")}
              </h2>
              <p className="mb-3 text-d2-cocoa" dir="auto">
                {step ? step.intro : t("forms.review.intro")}
              </p>
              {step ? null : (
                <div className="mb-3 grid grid-cols-1 gap-2">
                  {state.steps.map((part) => (
                    <section key={part.key} aria-label={part.title} className="rounded-xl bg-d2-ivory px-4 pt-0.5 pb-3">
                      <div className="flex items-center justify-between gap-4">
                        <h3 className={fpSmallHeading} dir="auto">
                          {part.title}
                        </h3>
                        <button
                          type="button"
                          className={`${fpLink} min-h-11 px-2 -me-2`}
                          aria-label={t("forms.review.editPart", { part: part.title })}
                          onClick={() => state.openStep(part.key)}
                        >
                          {t("forms.review.edit")}
                        </button>
                      </div>
                      <FormAnswers state={state} fields={part.fields} className="sm:grid-cols-2" />
                    </section>
                  ))}
                </div>
              )}
              <FormQuestions form={form} state={state} fields={shown} className={step ? fpFields : "grid"} />
              <FormTrap state={state} />
              <div className="grid gap-2.5">
                {at === 0 ? <p className={fpNote}>{t("forms.allNeeded")}</p> : null}
                <FormKept state={state} />
                <FormTrouble state={state} wrong={wrong.length} failureRef={failure} />
              </div>
              {/* Phones: the buttons stay at the thumb while the questions scroll. */}
              <div
                ref={actions}
                className="z-2 flex gap-2.5 bg-white pt-3 max-md:sticky max-md:bottom-0 max-md:-mx-4 max-md:rounded-b-2xl max-md:px-4 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] md:justify-between"
              >
                {at > 0 ? (
                  <button type="button" className={fpBack} disabled={state.busy} onClick={state.back}>
                    {t("forms.back")}
                  </button>
                ) : null}
                <FormNextButton form={form} state={state} className="max-md:flex-1 md:ms-auto md:min-w-44" />
              </div>
            </form>
          )}
        </div>
        {state.reference ? null : <FormKeptHere state={state} className="pt-2 text-center" />}
      </div>

      {small.length ? (
        <div className="grid gap-6 d2-gutter pt-6 md:pt-8">
          <FormPageExtras sections={small} across />
        </div>
      ) : null}
      {others}
    </div>
  );
}
