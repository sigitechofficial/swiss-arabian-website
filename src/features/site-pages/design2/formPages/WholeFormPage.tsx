"use client";

import { FormIcon } from "@/features/website-forms/components/FormIcon";
import {
  FormAnswerLine,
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
import { fpFieldsTwo, fpHeading, fpLinen, fpNote, fpPage, fpSheet, fpSmallHeading } from "@/styles/formPageChrome";
import { FormPageExtras, FormPagePhoto, FormPageTitle, FormPageTrail, type FormPageProps } from "./FormPageParts";

const partId = (key: string) => `form-part-${key}`;

/**
 * Option 3: the whole form on one page, straight on the page's cream, with a summary at the side that
 * fills itself in and stays in view. One button at the end checks everything and sends.
 */
export function WholeFormPage({ form, zoneCode, hero, small, others }: FormPageProps) {
  const t = useShopCopy();
  const state = useWebsiteForm({ form, zoneCode, language: useShopLocale() });
  const { steps, consents, problems } = state;
  const wrong = [...steps.flatMap((part) => part.fields), ...consents].filter((field) => problems[field.key]);
  const { panel, heading, failure } = useFormAttention(state.attention, wrong[0]?.key);
  const goTo = (key: string) => {
    const title = document.getElementById(partId(key));
    title?.focus({ preventScroll: true });
    title?.scrollIntoView({ block: "start" });
  };

  return (
    <div className={fpPage} data-quiet-form>
      <div className="d2-gutter">
        <FormPageTrail title={hero.title} />
        <header className="flex items-center justify-between gap-5 pb-5 md:gap-10">
          <FormPageTitle hero={hero} />
          <FormPagePhoto
            hero={hero}
            width={320}
            sizes="(min-width: 768px) 20rem, 6rem"
            className="size-24 shrink-0 rounded-2xl object-[45%_40%] md:h-32 md:w-80"
          />
        </header>
        <div className="grid grid-cols-1 items-start gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div ref={panel} className="min-w-0">
            {state.reference ? (
              <div className={fpSheet}>
                <FormThanks form={form} state={state} headingRef={heading} />
              </div>
            ) : (
              <form
                noValidate
                aria-label={t(`forms.railTitle.${form.key}`)}
                className="grid grid-cols-1 gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  state.sendAll();
                }}
              >
                <FormKept state={state} />
                <p className={fpNote}>{t("forms.allNeeded")}</p>
                {steps.map((part) => (
                  <section key={part.key} aria-labelledby={partId(part.key)}>
                    <h2 id={partId(part.key)} tabIndex={-1} className={fpHeading} dir="auto">
                      {part.title}
                    </h2>
                    {part.intro ? (
                      <p className="text-d2-cocoa" dir="auto">
                        {part.intro}
                      </p>
                    ) : null}
                    <FormQuestions form={form} state={state} fields={part.fields} className={`${fpFieldsTwo} mt-2`} />
                  </section>
                ))}
                <section aria-label={t("forms.review.consent")}>
                  <h2 className={fpHeading}>{t("forms.review.consent")}</h2>
                  <FormQuestions form={form} state={state} fields={consents} className="grid" />
                  <FormTrap state={state} />
                  <div className="mt-1 grid gap-2.5">
                    <FormTrouble state={state} wrong={wrong.length} failureRef={failure} />
                    <FormNextButton form={form} state={state} whole className="max-md:w-full md:min-w-52 md:justify-self-start" />
                    <FormKeptHere state={state} className="lg:hidden" />
                  </div>
                </section>
              </form>
            )}
          </div>

          <aside
            aria-label={t(`forms.railTitle.${form.key}`)}
            className={`${fpLinen} max-lg:hidden lg:sticky lg:top-[calc(var(--site-header-h,9.25rem)+1rem)]`}
          >
            <h2 className={fpHeading}>{t(`forms.railTitle.${form.key}`)}</h2>
            <ol className="m-0 my-1.5 grid list-none p-0">
              {steps.map((part, index) => {
                const filled = state.isFilled(part.key);
                return (
                  <li key={part.key} className="grid min-h-11 grid-cols-[1.75rem_minmax(0,1fr)] items-start gap-2.5 py-1.5">
                    <span
                      aria-hidden="true"
                      className={`inline-flex size-7 items-center justify-center rounded-full text-label font-medium ${filled ? "bg-copper text-white" : "bg-white text-copper"}`}
                    >
                      {filled ? <FormIcon name="check" className="size-4" strokeWidth={1.8} /> : index + 1}
                    </span>
                    <div className="min-w-0 pt-0.75">
                      {state.reference ? (
                        <p className={fpSmallHeading}>{part.title}</p>
                      ) : (
                        <button
                          type="button"
                          className={`relative cursor-pointer border-0 bg-transparent p-0 text-start ${fpSmallHeading} after:absolute after:-inset-x-1.5 after:-inset-y-2.5 after:content-[''] hover:text-copper`}
                          aria-label={filled ? t("forms.stepDone", { step: part.title }) : undefined}
                          onClick={() => goTo(part.key)}
                        >
                          <bdi>{part.title}</bdi>
                        </button>
                      )}
                      <FormAnswerLine state={state} fields={part.fields} className={`${fpNote} line-clamp-3 wrap-anywhere`} />
                    </div>
                  </li>
                );
              })}
            </ol>
            {state.reference ? null : <FormKeptHere state={state} />}
          </aside>
        </div>
        {small.length ? (
          <div className="grid gap-6 pt-8">
            <FormPageExtras sections={small} across />
          </div>
        ) : null}
      </div>
      {others}
    </div>
  );
}
