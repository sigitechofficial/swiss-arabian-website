"use client";

import { useId, useMemo } from "react";
import { useUnderChat } from "@/features/site-pages/design2/formPages/useFormPlace";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { fpBlocks, fpFields, fpMissing, fpSheet } from "@/styles/formPageChrome";
import { useFormMoment } from "../hooks/useFormMoment";
import { useOpenForm, useOpenFormVoice } from "../hooks/useOpenForm";
import type { FormField, WebsiteForm } from "../types";
import { withOtherAnswers } from "../utils/formAnswers";
import { fieldId, FormScope } from "../formScope";
import { useFormSeen } from "../hooks/useFormSeen";
import { FormIcon } from "./FormIcon";
import { FormFailure, FormFilesGone, FormNotNow, FormQuestions, FormSendButton, FormThanks, FormTrap, useFormWords } from "./FormParts";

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
export function FormCard({
  form: given,
  zoneCode,
  name,
  title,
  wideTexts = false,
  className = "",
  among = false,
  onSent,
}: {
  form: WebsiteForm;
  zoneCode: string;
  /** What a screen reader calls the form: the page's title. */
  name?: string;
  /** A heading in the card, where the page's own title is about more than the form (/contact). */
  title?: string;
  /** A long text always takes the whole line, never the free half beside a question. */
  wideTexts?: boolean;
  className?: string;
  /** Set among other things (a section, a message): its fields get ids of their own, as the page may hold another form. */
  among?: boolean;
  onSent?: () => void;
}) {
  const own = useId();
  const scope = among ? `${own}-` : "";
  const t = useShopCopy();
  const language = useShopLocale();
  const other = t("forms.other");
  const which = t("forms.otherWhich");
  const form = useMemo(() => withOtherAnswers(given, { other, which }), [given, other, which]);
  const words = useFormWords(form);
  const moment = useFormMoment(form.availability);
  const { state, steady } = useOpenForm(form, zoneCode, language, onSent);
  const { parts, consents, problems } = state;
  const questions = useMemo(() => parts.flatMap((part) => part.fields), [parts]);
  const fields = useMemo(() => [...questions, ...consents], [questions, consents]);
  const halfTexts = useMemo(() => new Set(wideTexts ? [] : halfLineTexts(questions)), [questions, wideTexts]);
  const wrong = fields.filter((field) => problems[field.key]);
  const missingText = wrong.length
    ? t(wrong.every((field) => problems[field.key] === "REQUIRED") ? "forms.short.missing" : "forms.problems", {
        count: wrong.length,
      })
    : "";
  const { panel, heading, failure, appeared, missing } = useOpenFormVoice(state, fields, missingText, scope);
  useFormSeen(panel, form.key, zoneCode, moment === "open");
  const underChat = useUnderChat(panel);
  const PartTitle = title ? "h3" : "h2";
  const goToFirst = () => {
    const field = document.getElementById(fieldId(scope, wrong[0].key));
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center" });
  };

  return (
    <FormScope value={scope}>
    <div
      ref={panel}
      data-plain-form
      data-form-under-chat={underChat || undefined}
      // Its columns follow the room it has (a page, a section, a narrow message), not the screen.
      className={`@container w-full min-w-0 text-start tracking-normal ${className}`}
    >
    {state.reference ? (
      <div className={fpSheet}>
        <FormThanks form={form} state={state} headingRef={heading} among={among} />
      </div>
    ) : moment === "soon" || moment === "closed" ? (
      <div className={`${fpSheet} grid gap-5`}>
        {title ? <h2 className="m-0 text-body leading-6 font-medium">{title}</h2> : null}
        <FormNotNow form={form} moment={moment} />
      </div>
    ) : (
      <form
        noValidate
        aria-label={title ?? name ?? words.name}
        // The page is held still by useSteadyPage; the browser's own way would move it twice.
        // Not seen until the browser knows that it is open; its room is kept.
        className={`${fpBlocks} [overflow-anchor:none] ${fpSheet} ${moment ? "" : "invisible"}`}
        onSubmit={(event) => {
          event.preventDefault();
          state.checkAndSend();
        }}
        {...steady}
      >
        {title ? <h2 className="m-0 text-body leading-6 font-medium">{title}</h2> : null}
        {/* Answers that are back speak for themselves; a file that is not must be said. */}
        <FormFilesGone state={state} />
        <div className={fpFields}>
          {parts.map((part) => (
            // The groups' titles are heard, not seen: the questions say the same again (owner, 2026-12-31).
            <div key={part.key} role="group" aria-labelledby={`form-part-${scope}${part.key}`} className="contents">
              <PartTitle id={`form-part-${scope}${part.key}`} className="sr-only" dir="auto">
                {part.title}
              </PartTitle>
              <FormQuestions form={form} state={state} fields={part.fields} halfTexts={halfTexts} />
            </div>
          ))}
        </div>
        <section aria-label={t("forms.review.consent")} className="-mt-2.75">
          {/* The consent reads as the labels do: 12px (owner, 2027-01-01). */}
          <FormQuestions form={form} state={state} fields={consents} className="grid [&_label]:text-caption [&_label]:leading-5" />
          <FormTrap state={state} />
          <div className="mt-5 grid gap-4">
            {missingText ? (
              <button type="button" className={fpMissing} onClick={goToFirst}>
                <FormIcon name="alert" className="size-4.5" />
                {missingText}
              </button>
            ) : null}
            <FormFailure state={state} failureRef={failure} />
            <FormSendButton form={form} state={state} className="justify-self-start @max-2xl:w-full @2xl:min-w-52" />
          </div>
        </section>
        <p ref={appeared} role="status" className="sr-only" />
        <p ref={missing} role="alert" className="sr-only" />
      </form>
    )}
    </div>
    </FormScope>
  );
}
