"use client";

import { FieldErrorText, useFieldError } from "./FieldErrors";
import { useId } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { Select } from "@/components/ui/select/Select";
import { Combobox } from "@/components/ui/select/Combobox";
import { cbox, cboxGrid, cboxHead, fldCheck, fldFull, fldHint, fldSelectLabel, fldSelectTrigger } from "@/styles/checkoutChrome";
import type { CheckoutAnswers, CheckoutQuestion } from "../../types/checkout";
import { TEXT_ANSWER_MAX, countryQuestionOptions } from "../../utils/checkoutQuestions";

type CheckoutQuestionsProps = {
  questions: readonly CheckoutQuestion[];
  answers: CheckoutAnswers;
  onAnswer: (key: string, value: string) => void;
};

/**
 * The market's checkout questions (admin: Checkout questions), between the
 * delivery address and the shipping method. Labels, options and hints arrive
 * in the shopper's language and are shown as given. Nothing renders when the
 * market asks nothing.
 */
export function CheckoutQuestions({ questions, answers, onAnswer }: CheckoutQuestionsProps) {
  const t = useShopCopy();
  if (questions.length === 0) return null;
  return (
    <section className={cbox} aria-labelledby="checkout-questions-title">
      <header className={cboxHead}>
        <h2 id="checkout-questions-title">{t("checkout.questions.title")}</h2>
      </header>
      <div className={cboxGrid}>
        {questions.map((question) => (
          <QuestionField
            key={question.key}
            question={question}
            value={answers[question.key] ?? ""}
            onChange={(value) => onAnswer(question.key, value)}
          />
        ))}
      </div>
    </section>
  );
}

function QuestionField({
  question,
  value,
  onChange,
}: {
  question: CheckoutQuestion;
  value: string;
  onChange: (value: string) => void;
}) {
  const t = useShopCopy();
  const helpId = useId();
  const name = `question-${question.key}`;
  // A required answer left out on Place order: text under the field, tied to it (UAE-G883).
  const problem = useFieldError(name);
  const describedBy = [question.help ? helpId : null, problem.error ? problem.errorId : null].filter(Boolean).join(" ") || undefined;
  const invalid = problem.error ? true : undefined;
  // `<small>`, not `<span>`: the field shell styles its direct spans as the label.
  const help = question.help ? (
    <small id={helpId} className={fldHint}>
      {question.help}
    </small>
  ) : null;

  if (question.type === "CHECKBOX") {
    return (
      <div className="col-span-full flex flex-col gap-1">
        <label className={fldCheck}>
          <input
            type="checkbox"
            name={name}
            required={question.required}
            aria-describedby={describedBy}
            aria-invalid={invalid}
            checked={value === "true"}
            onChange={(event) => onChange(event.target.checked ? "true" : "false")}
          />
          <span>
            {question.label}
            {question.required ? null : <> <span className={fldHint}>{t("checkout.form.optional")}</span></>}
          </span>
        </label>
        {help}
        <FieldErrorText name={name} />
      </div>
    );
  }

  const label = (
    <span>
      {question.label}
      {question.required ? null : <> <span className={fldHint}>{t("checkout.form.optional")}</span></>}
    </span>
  );

  if (question.type === "SELECT" || question.type === "COUNTRY") {
    const options = question.options ?? [];
    return (
      <div className="col-span-full flex flex-col gap-1.5">
        {/* The visible label keeps the "Optional" note; the dropdown is named by the question. */}
        <span className={fldSelectLabel} aria-hidden="true">
          {question.label}
          {question.required ? null : <> <span className={fldHint}>{t("checkout.form.optional")}</span></>}
        </span>
        {question.type === "COUNTRY" ? (
          // About 240 countries: the dropdown with a search box. The code, nationality words and
          // short forms find one too ("AE", "Emirati", "UAE"); suggested countries come first.
          <Combobox
            label={question.label}
            labelHidden
            name={name}
            required={question.required}
            describedBy={describedBy}
            invalid={invalid}
            placeholder={t("checkout.questions.chooseCountry")}
            value={value}
            options={countryQuestionOptions(options, {
              suggested: t("checkout.questions.suggestedCountries"),
              all: t("checkout.questions.allCountries"),
            })}
            onChange={onChange}
            triggerClassName={fldSelectTrigger}
          />
        ) : (
          <Select
            label={question.label}
            labelHidden
            name={name}
            required={question.required}
            describedBy={describedBy}
            invalid={invalid}
            placeholder={t("checkout.questions.choose")}
            value={value}
            options={options}
            onChange={onChange}
            triggerClassName={fldSelectTrigger}
          />
        )}
        {help}
        <FieldErrorText name={name} />
      </div>
    );
  }

  return (
    <label className={fldFull}>
      {label}
      <input
        type={question.type === "DATE" ? "date" : "text"}
        name={name}
        required={question.required}
        maxLength={question.type === "TEXT" ? TEXT_ANSWER_MAX : undefined}
        aria-describedby={describedBy}
        aria-invalid={invalid}
        data-empty={value ? undefined : ""}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {help}
      <FieldErrorText name={name} />
    </label>
  );
}
