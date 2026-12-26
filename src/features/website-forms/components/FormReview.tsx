"use client";

import { formatPhoneNumber } from "@/components/ui/phone/usePhoneNumberField";
import { intlLocale } from "@/lib/i18n/locales";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { wfLink, wfReviewList, wfReviewPart, wfReviewRow } from "@/styles/websiteFormChrome";
import type { FormField } from "../types";
import type { WebsiteFormState } from "../hooks/useWebsiteForm";

/** What an answer reads as: the chosen options' names, a day in words, a file's name. */
export function FormAnswerText({ field, state }: { field: FormField; state: WebsiteFormState }) {
  const locale = useShopLocale();
  if (field.type === "FILE") return <bdi>{state.files[field.key]?.name}</bdi>;
  const value = state.answers[field.key];
  const values = Array.isArray(value) ? value : [value ?? ""];
  if (field.options) {
    const names = values.map((item) => field.options?.find((option) => option.value === item)?.label ?? item);
    return names.map((name, index) => (
      <span key={name}>
        <bdi>{name}</bdi>
        {index < names.length - 1 ? ", " : ""}
      </span>
    ));
  }
  const text = values[0].trim();
  if (!text) return null;
  if (field.type === "DATE")
    return new Intl.DateTimeFormat(intlLocale(locale), {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${text}T00:00:00Z`));
  if (field.type === "PHONE") return <bdi dir="ltr">{formatPhoneNumber(text)}</bdi>;
  if (field.type === "EMAIL" || field.type === "URL" || field.type === "NUMBER") return <bdi dir="ltr">{text}</bdi>;
  return <span dir="auto">{text}</span>;
}

/** The last page: every answer, page by page, each with its way back. */
export function FormReview({ state }: { state: WebsiteFormState }) {
  const t = useShopCopy();
  return (
    <div className="mt-3">
      {state.steps.map((step) => {
        const answered = step.fields.filter((field) => !state.isBlank(field));
        const blank = step.fields.filter((field) => state.isBlank(field));
        return (
          <section key={step.key} className={wfReviewPart} aria-label={step.title}>
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-title-sm leading-[1.4] font-medium" dir="auto">
                {step.title}
              </h3>
              <button
                type="button"
                className={`${wfLink} min-h-11 px-2 text-body-sm font-medium -me-2`}
                aria-label={t("forms.review.editPart", { part: step.title })}
                onClick={() => state.openStep(step.key)}
              >
                {t("forms.review.edit")}
              </button>
            </div>
            <dl className={wfReviewList}>
              {answered.map((field) => (
                <div key={field.key} className={wfReviewRow}>
                  <dt className="text-label leading-[1.4] text-d2-cocoa">
                    <bdi>{field.label}</bdi>
                  </dt>
                  <dd className="m-0 min-w-0 text-body wrap-anywhere whitespace-pre-line">
                    <FormAnswerText field={field} state={state} />
                  </dd>
                </div>
              ))}
            </dl>
            {blank.length ? (
              <p className="mt-2 text-label text-d2-cocoa">
                {t("forms.review.blank", { fields: blank.map((field) => field.label).join(", ") })}
              </p>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
