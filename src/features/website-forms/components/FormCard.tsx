"use client";

import { useMemo } from "react";
import { useUnderChat } from "@/features/site-pages/design2/formPages/useFormPlace";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { fpBlocks, fpFields, fpMissing, fpSheet } from "@/styles/formPageChrome";
import { useOpenForm, useOpenFormVoice } from "../hooks/useOpenForm";
import type { FormField, WebsiteForm } from "../types";
import { fieldId } from "./FormFieldControl";
import { FormIcon } from "./FormIcon";
import { FormFailure, FormFilesGone, FormQuestions, FormSendButton, FormThanks, FormTrap, useFormWords } from "./FormParts";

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
 * A form staff set in the admin (Website → Forms), whole in one white card, with as few words as it can do
 * with (owner, 2026-12-31: "Reduce text"): one label a field; every question in one list, an optional one
 * says so in its label. The parts' introductions stay in the admin, not shown. The page around it is the
 * brand's.
 */
export function FormCard({ form, zoneCode, name }: { form: WebsiteForm; zoneCode: string; /** What a screen reader calls the form: the page's title. */ name?: string }) {
  const t = useShopCopy();
  const language = useShopLocale();
  const words = useFormWords(form);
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
  const underChat = useUnderChat(panel);
  const goToFirst = () => {
    const field = document.getElementById(fieldId(wrong[0].key));
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center" });
  };

  return (
    <div ref={panel} data-plain-form data-form-under-chat={underChat || undefined} className="min-w-0 tracking-normal">
    {state.reference ? (
      <div className={fpSheet}>
        <FormThanks form={form} state={state} headingRef={heading} />
      </div>
    ) : (
      <form
        noValidate
        aria-label={name ?? words.name}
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
  );
}
