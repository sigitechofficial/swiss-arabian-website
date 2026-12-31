"use client";

import { FormIcon } from "@/features/website-forms/components/FormIcon";
import {
  FormAnswerLine,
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
import { useWebsiteForm } from "@/features/website-forms/hooks/useWebsiteForm";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { fpFieldsTwo, fpHeading, fpLink, fpNote, fpPage, fpSheet } from "@/styles/formPageChrome";
import { FormPageExtras, FormPagePhoto, FormPageTitle, FormPageTrail, type FormPageProps } from "./FormPageParts";

/**
 * Option 1: the picture and the page's own words beside a form that folds. One part is open at a time;
 * a finished part closes to one line with its answers and "Edit", so there is no page to go back to,
 * and the closed parts are what is read through before sending.
 */
export function FoldingFormPage({ form, zoneCode, hero, small, others }: FormPageProps) {
  const t = useShopCopy();
  const state = useWebsiteForm({ form, zoneCode, language: useShopLocale() });
  const { step, stepKeys, problems } = state;
  const shown = step ? step.fields : state.consents;
  const wrong = shown.filter((field) => problems[field.key]);
  const { panel, heading, failure } = useFormAttention(state.attention, wrong[0]?.key);

  return (
    <div className={fpPage} data-quiet-form>
      <div className="d2-gutter">
        <FormPageTrail title={hero.title} />
        <div className="grid grid-cols-1 gap-x-8 gap-y-4 lg:grid-cols-[22rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
          <header className="grid content-start gap-3">
            <FormPagePhoto
              hero={hero}
              width={352}
              sizes="(min-width: 1024px) 352px, 100vw"
              className="h-32 w-full rounded-2xl object-[50%_40%] md:h-48 lg:aspect-4/3 lg:h-auto"
            />
            <FormPageTitle hero={hero} />
          </header>

          <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            {state.reference ? (
              <div ref={panel} className={fpSheet}>
                <FormThanks form={form} state={state} headingRef={heading} />
              </div>
            ) : (
              <form
                noValidate
                aria-label={t(`forms.railTitle.${form.key}`)}
                className="grid grid-cols-1 gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  state.proceed();
                }}
              >
                <FormKept state={state} />
                {stepKeys.map((key, index) => {
                  const part = state.steps.find((item) => item.key === key);
                  const name = part ? part.title : t("forms.review.title");
                  const open = key === state.stepKey;
                  const done = state.isDone(key);
                  const number = (
                    <span
                      aria-hidden="true"
                      className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full text-label font-medium ${open ? "bg-copper text-white" : "bg-d2-linen text-copper"}`}
                    >
                      {done ? <FormIcon name="check" className="size-4" strokeWidth={1.8} /> : index + 1}
                    </span>
                  );
                  if (!open)
                    return (
                      <section key={key} className="rounded-2xl bg-white px-4 py-2 md:px-6" aria-label={name}>
                        <div className="flex min-h-11 items-center gap-3">
                          {number}
                          <div className="min-w-0 flex-1">
                            <h2 className={`text-body-sm leading-5.5 font-medium ${done ? "" : "text-d2-cocoa"}`} dir="auto">
                              {name}
                            </h2>
                            {part && step ? <FormAnswerLine state={state} fields={part.fields} className={`${fpNote} truncate`} /> : null}
                          </div>
                          {state.canOpen(key) ? (
                            <button
                              type="button"
                              className={`${fpLink} min-h-11 px-2 -me-2`}
                              aria-label={part ? t("forms.review.editPart", { part: name }) : name}
                              onClick={() => state.openStep(key)}
                            >
                              {t("forms.review.edit")}
                            </button>
                          ) : null}
                        </div>
                        {/* On the last part the closed ones open up as question and answer, to read through. */}
                        {part && !step ? (
                          <div className="pt-1 pb-2 md:ps-10">
                            <FormAnswers state={state} fields={part.fields} className="sm:grid-cols-2 xl:grid-cols-3" />
                          </div>
                        ) : null}
                      </section>
                    );
                  return (
                    <div key={key} ref={panel} className={fpSheet}>
                      <div className="mb-3 flex gap-3">
                        {number}
                        <div className="min-w-0">
                          <h2 ref={heading} tabIndex={-1} className={fpHeading} dir="auto">
                            {name}
                          </h2>
                          <p className="text-d2-cocoa" dir="auto">
                            {part ? part.intro : t("forms.review.intro")}
                          </p>
                        </div>
                      </div>
                      <FormQuestions form={form} state={state} fields={shown} className={part ? fpFieldsTwo : "grid"} />
                      <div className="grid gap-2.5">
                        <FormTrouble state={state} wrong={wrong.length} failureRef={failure} />
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                          <p className={fpNote}>{index === 0 ? t("forms.allNeeded") : null}</p>
                          <FormNextButton form={form} state={state} className="max-md:w-full md:min-w-44" />
                        </div>
                      </div>
                    </div>
                  );
                })}
                <FormTrap state={state} />
                <FormKeptHere state={state} className="flex flex-wrap items-center gap-x-4 px-4 md:px-6" />
              </form>
            )}
          </div>

          <div className="grid content-start gap-5 pt-1">
            <FormPageExtras sections={small.filter((section) => section.type !== "LINK_CARDS")} />
          </div>
        </div>
        {/* The links go under both columns: beside a folded form they would hang far below it. */}
        <div className="grid grid-cols-1 gap-5 pt-5 md:pt-6">
          <FormPageExtras sections={small.filter((section) => section.type === "LINK_CARDS")} across />
        </div>
      </div>
      {others}
    </div>
  );
}
