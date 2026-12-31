"use client";

import { useState, type RefObject } from "react";
import { BusyLabel, busyButtonProps } from "@/components/ui/BusyContent";
import { DecisionDialog } from "@/components/ui/DecisionDialog";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  fpAlert,
  fpBack,
  fpHeading,
  fpKept,
  fpLink,
  fpNext,
  fpNote,
} from "@/styles/formPageChrome";
import { REVIEW_STEP, type WebsiteFormState } from "../hooks/useWebsiteForm";
import type { FormField, WebsiteForm } from "../types";
import { FormFieldControl } from "./FormFieldControl";
import { FormIcon } from "./FormIcon";
import { FormAnswerText } from "./FormReview";
import { PrivacyLink } from "./WebsiteForm";

/** The parts every compact form page is made of; each page only arranges them. */
type Shared = { form: WebsiteForm; state: WebsiteFormState };

export function FormQuestions({
  form,
  state,
  fields,
  className,
  plain,
  sayOptional,
  halfTexts,
}: Shared & {
  fields: readonly FormField[];
  className?: string;
  plain?: boolean;
  sayOptional?: boolean;
  /** The long texts that share a line with the question before them. */
  halfTexts?: ReadonlySet<string>;
}) {
  return (
    <div className={className} inert={state.busy}>
      {fields.map((field) => (
        <FormFieldControl
          key={field.key}
          compact
          plain={plain}
          sayOptional={sayOptional}
          halfText={halfTexts?.has(field.key)}
          field={field}
          value={state.answers[field.key]}
          file={state.files[field.key]}
          problem={state.problems[field.key]}
          maxFileBytes={form.maxFileBytes}
          onAnswer={(value) => state.answer(field, value)}
          onFile={(file) => state.addFile(field, file)}
          onLeave={() => state.checkOne(field, { emptied: true })}
          link={field.type === "CONSENT" ? <PrivacyLink /> : undefined}
        />
      ))}
    </div>
  );
}

/** People never see this box; a program that fills everything in gives itself away. */
export function FormTrap({ state }: { state: WebsiteFormState }) {
  return (
    <div className="sr-only" aria-hidden="true">
      <input type="text" name="extra_line" tabIndex={-1} autoComplete="off" onChange={(event) => state.setExtra(event.target.value)} />
    </div>
  );
}

/** Answers of an earlier visit in this tab were put back. */
export function FormKept({ state }: { state: WebsiteFormState }) {
  const t = useShopCopy();
  return state.kept ? (
    <div className={fpKept} role="status">
      <p>{t(state.kept === "noFiles" ? "forms.keptNoFiles" : "forms.kept")}</p>
      <button type="button" className={`${fpLink} min-h-11`} onClick={state.dismissKept}>
        {t("forms.close")}
      </button>
    </div>
  ) : null;
}

/** What stops the form: how many answers to look at, or why it was not sent. */
export function FormTrouble({
  state,
  wrong,
  failureRef,
  plain = false,
}: {
  state: WebsiteFormState;
  /** How many answers to look at; or which ones, then named (the page says them aloud itself). */
  wrong: number | readonly FormField[];
  failureRef: RefObject<HTMLDivElement | null>;
  /** Nothing heavier than regular. */
  plain?: boolean;
}) {
  const t = useShopCopy();
  const icon = <FormIcon name="alert" className="size-5 text-[var(--sa-action-danger)]" />;
  return (
    <>
      {typeof wrong !== "number" ? (
        wrong.length ? (
          <div className={fpAlert}>
            {icon}
            <div>
              <p className="font-medium">{t("forms.problems", { count: wrong.length })}</p>
              <p>
                {wrong.map((field, index) => (
                  <span key={field.key}>
                    {index ? <span aria-hidden="true"> · </span> : null}
                    <bdi>{field.type === "CONSENT" ? t("forms.review.consent") : field.label}</bdi>
                  </span>
                ))}
              </p>
            </div>
          </div>
        ) : null
      ) : wrong ? (
        <p role="alert" className={fpAlert}>
          {icon}
          {t("forms.problems", { count: wrong })}
        </p>
      ) : null}
      {state.failure ? (
        <div ref={failureRef} tabIndex={-1} role="alert" className={fpAlert}>
          {icon}
          <div>
            <p className={plain ? undefined : "font-medium"}>{t("forms.failed.title")}</p>
            <p>
              {t(
                state.failure === "tooMany"
                  ? "forms.failed.tooMany"
                  : state.failure === "closed"
                    ? "forms.failed.closed"
                    : state.failure === "answers"
                      ? "forms.failed.changed"
                      : "forms.failed.body",
              )}
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}

/** The form's main button: the next part, the last one, or send. `whole`: every part is on the page. */
export function FormNextButton({ form, state, whole = false, className = "" }: Shared & { whole?: boolean; className?: string }) {
  const t = useShopCopy();
  const { stepKeys, stepKey } = state;
  const label =
    whole || !state.step
      ? state.failure
        ? t("forms.retry")
        : t(`forms.submit.${form.key}`)
      : state.editing
        ? t("forms.backToReview")
        : stepKeys[stepKeys.indexOf(stepKey) + 1] === REVIEW_STEP
          ? t("forms.toReview")
          : t("forms.next");
  return (
    <button type="submit" className={`${fpNext} ${className}`} aria-disabled={state.busy || undefined} {...busyButtonProps(state.busy)}>
      <BusyLabel busy={state.busy} status={t("forms.sending")}>
        {label}
      </BusyLabel>
    </button>
  );
}

/** Where the answers are kept, and the way to empty the form. `plain`: only the second, once there is something to empty. */
export function FormKeptHere({
  state,
  className = "",
  plain = false,
  onCleared,
}: {
  state: WebsiteFormState;
  className?: string;
  plain?: boolean;
  onCleared?: () => void;
}) {
  const t = useShopCopy();
  const [clearing, setClearing] = useState(false);
  return (
    <div className={`${fpNote} ${className}`}>
      {plain ? null : <p>{t("forms.keptHere")}</p>}
      {state.hasAnswers ? (
        <button type="button" className={`${fpLink} min-h-11`} onClick={() => setClearing(true)}>
          {t("forms.clear")}
        </button>
      ) : null}
      <DecisionDialog
        open={clearing}
        title={t("forms.clearConfirm")}
        primary={{
          label: t("forms.clear"),
          onClick: () => {
            setClearing(false);
            state.clear();
            onCleared?.();
          },
        }}
        secondary={{ label: t("forms.close"), onClick: () => setClearing(false) }}
        onDismiss={() => setClearing(false)}
      />
    </div>
  );
}

/** Answers with their questions, two or three a row. */
export function FormAnswers({ state, fields, className = "" }: { state: WebsiteFormState; fields: readonly FormField[]; className?: string }) {
  const t = useShopCopy();
  const answered = fields.filter((field) => !state.isBlank(field));
  const blank = fields.filter((field) => state.isBlank(field));
  return (
    <>
      <dl className={`m-0 grid gap-x-5 gap-y-1.5 ${className}`}>
        {answered.map((field) => (
          <div key={field.key} className="min-w-0">
            <dt className="text-caption leading-4.5 text-d2-cocoa">
              <bdi>{field.label}</bdi>
            </dt>
            <dd className="m-0 text-body-sm leading-5 wrap-anywhere whitespace-pre-line">
              <FormAnswerText field={field} state={state} />
            </dd>
          </div>
        ))}
      </dl>
      {blank.length ? (
        <p className="mt-1.5 text-caption leading-4.5 text-d2-cocoa">
          {t("forms.review.blank", { fields: blank.map((field) => field.label).join(", ") })}
        </p>
      ) : null}
    </>
  );
}

/** The answers alone, on one line: "Retail Stores · Dubai · Sales Advisor". */
export function FormAnswerLine({ state, fields, className }: { state: WebsiteFormState; fields: readonly FormField[]; className: string }) {
  const answered = fields.filter((field) => !state.isBlank(field));
  return answered.length ? (
    <p className={className}>
      {answered.map((field, index) => (
        <span key={field.key}>
          {index ? <span aria-hidden="true"> · </span> : null}
          <FormAnswerText field={field} state={state} />
        </span>
      ))}
    </p>
  ) : null;
}

/** After it was sent: thanks, the reference number, and what comes next. */
export function FormThanks({
  form,
  state,
  headingRef,
  className = "",
}: Shared & { headingRef: RefObject<HTMLHeadingElement | null>; className?: string }) {
  const t = useShopCopy();
  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <span className="inline-flex size-10 items-center justify-center rounded-full bg-d2-linen text-copper">
        <FormIcon name="check" />
      </span>
      <div>
        <h2 ref={headingRef} tabIndex={-1} className={fpHeading}>
          {t(`forms.sent.title.${form.key}`)}
        </h2>
        <p className="mt-0.5 max-w-120 text-d2-cocoa">{t(`forms.sent.body.${form.key}`)}</p>
      </div>
      <div className="rounded-xl bg-d2-linen px-4 py-3">
        <p className={fpNote}>{t("forms.sent.reference")}</p>
        <p className="text-title-sm leading-6.5 font-medium">
          <bdi dir="ltr">{state.reference}</bdi>
        </p>
        <p className={fpNote}>{t("forms.sent.keep")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <LocaleLink href="/" className={fpBack}>
          {t("forms.sent.home")}
        </LocaleLink>
        <button type="button" className={`${fpLink} min-h-11`} onClick={state.clear}>
          {t("forms.sent.again")}
        </button>
      </div>
    </div>
  );
}
