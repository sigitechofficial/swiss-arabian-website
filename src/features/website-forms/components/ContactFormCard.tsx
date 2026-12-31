"use client";

import { useMemo } from "react";
import { fieldId } from "./FormFieldControl";
import { FormIcon } from "./FormIcon";
import { FormFailure, FormFilesGone, FormQuestions, FormSendButton, FormThanks, FormTrap } from "./FormParts";
import { useOpenForm, useOpenFormVoice } from "../hooks/useOpenForm";
import type { WebsiteForm } from "../types";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { fpBlocks, fpFields, fpMissing, fpSheet } from "@/styles/formPageChrome";


/**
 * The "Contact us" form staff set in the admin (Website → Forms; owner, 2027-01-01: "on contact us we
 * need a form"), as one card for the contact pages of every brand and design. Off in the admin: the page
 * has no card. A brand restyles it through the colour variables of the card's wrapper.
 */
export function ContactFormCard({ form, zoneCode, className = "" }: { form: WebsiteForm; zoneCode: string; className?: string }) {
  const t = useShopCopy();
  const language = useShopLocale();
  const { state, steady } = useOpenForm(form, zoneCode, language);
  const { parts, consents, problems } = state;
  const questions = useMemo(() => parts.flatMap((part) => part.fields), [parts]);
  const fields = useMemo(() => [...questions, ...consents], [questions, consents]);
  // A message is written at full width, never squeezed beside a half-line question.
  const halfTexts = useMemo(() => new Set<string>(), []);
  const wrong = fields.filter((field) => problems[field.key]);
  const missingText = wrong.length
    ? t(wrong.every((field) => problems[field.key] === "REQUIRED") ? "forms.short.missing" : "forms.problems", {
        count: wrong.length,
      })
    : "";
  const { panel, heading, failure, appeared, missing } = useOpenFormVoice(state, fields, missingText);
  const goToFirst = () => {
    const field = document.getElementById(fieldId(wrong[0].key));
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center" });
  };

  return (
    <section ref={panel} aria-labelledby="contact-form-title" className={`min-w-0 ${className}`} data-contact-form="" data-plain-form="">
      {state.reference ? (
        <div className={fpSheet}>
          <FormThanks form={form} state={state} headingRef={heading} />
        </div>
      ) : (
        <form
          noValidate
          aria-labelledby="contact-form-title"
          className={`${fpBlocks} [overflow-anchor:none] ${fpSheet}`}
          onSubmit={(event) => {
            event.preventDefault();
            state.checkAndSend();
          }}
          {...steady}
        >
          <h2 id="contact-form-title" className="m-0 text-body leading-6 font-medium outline-none">
            {t(`forms.railTitle.${form.key}`)}
          </h2>
          <FormFilesGone state={state} />
          <div className={fpFields}>
            {parts.map((part) => (
              <div key={part.key} role="group" aria-labelledby={`form-part-${part.key}`} className="contents">
                <h3 id={`form-part-${part.key}`} className="sr-only" dir="auto">
                  {part.title}
                </h3>
                <FormQuestions form={form} state={state} fields={part.fields} halfTexts={halfTexts} />
              </div>
            ))}
          </div>
          <div className="-mt-2.75">
            {/* The consent reads as the labels do: 12px (owner 2027-01-01: "this text looks different"). */}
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
              <FormSendButton form={form} state={state} className="justify-self-start max-md:w-full md:min-w-52" />
            </div>
          </div>
          <p ref={appeared} role="status" className="sr-only" />
          <p ref={missing} role="alert" className="sr-only" />
        </form>
      )}
    </section>
  );
}
