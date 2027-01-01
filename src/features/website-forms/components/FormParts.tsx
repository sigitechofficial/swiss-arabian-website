"use client";

import type { RefObject } from "react";
import { BusyLabel, busyButtonProps } from "@/components/ui/BusyContent";
import { usePolicyLinks } from "@/features/site-pages/hooks/usePolicyLinks";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  fpAlert,
  fpGroup,
  fpHeading,
  fpHome,
  fpKept,
  fpLink,
  fpNote,
  fpSend,
  fpTextLink,
} from "@/styles/formPageChrome";
import { tapAreaOverlay } from "@/styles/tapArea";
import type { WebsiteFormState } from "../hooks/useWebsiteForm";
import { BUILT_IN_FORM_KEYS, type BuiltInFormKey, type FormField, type WebsiteForm } from "../types";
import { FormFieldControl } from "./FormFieldControl";
import { isTickBox } from "../utils/formAnswers";
import { FormIcon } from "./FormIcon";

/** What the form page is made of; the page arranges them. */
type Shared = { form: WebsiteForm; state: WebsiteFormState };

/** The form's own words (staff's), else the website's: those of a built-in form, or the general ones. */
export function useFormWords(form: WebsiteForm) {
  const t = useShopCopy();
  const key: BuiltInFormKey | "other" = BUILT_IN_FORM_KEYS.find((known) => known === form.key) ?? "other";
  return {
    name: t(`forms.railTitle.${key}`),
    submit: form.words?.submit ?? t(`forms.submit.${key}`),
    thanksTitle: form.words?.thanksTitle ?? t(`forms.sent.title.${key}`),
    thanksBody: form.words?.thanksBody ?? t(`forms.sent.body.${key}`),
  };
}

function PrivacyLink() {
  const t = useShopCopy();
  const { PRIVACY } = usePolicyLinks();
  return PRIVACY ? (
    <LocaleLink href={PRIVACY} target="_blank" className={`${tapAreaOverlay} ${fpTextLink}`}>
      {t("forms.privacy")}
    </LocaleLink>
  ) : null;
}

export function FormQuestions({
  form,
  state,
  fields,
  className = fpGroup,
  halfTexts,
}: Shared & {
  fields: readonly FormField[];
  className?: string;
  /** The long texts that share a line with the question before them. */
  halfTexts?: ReadonlySet<string>;
}) {
  return (
    <div className={className} inert={state.busy}>
      {fields.map((field) => (
        <FormFieldControl
          key={field.key}
          halfText={halfTexts?.has(field.key)}
          field={field}
          value={state.answers[field.key]}
          files={state.files[field.key]}
          problem={state.problems[field.key]}
          maxFileBytes={field.maxFileBytes ?? form.maxFileBytes}
          maxAllFilesBytes={form.maxAllFilesBytes}
          onAnswer={(value) => state.answer(field, value)}
          onFiles={(chosen) => state.addFiles(field, chosen)}
          onRemoveFile={(file) => state.removeFile(field, file)}
          onLeave={() => state.checkOne(field)}
          link={isTickBox(field) ? <PrivacyLink /> : undefined}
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

/** Answers of an earlier visit in this tab were put back, but the browser cannot keep a file. */
export function FormFilesGone({ state }: { state: WebsiteFormState }) {
  const t = useShopCopy();
  return state.kept === "noFiles" ? (
    <div className={fpKept} role="status">
      <p>{t("forms.keptNoFiles")}</p>
      <button type="button" className={`${fpLink} min-h-11`} onClick={state.dismissKept}>
        {t("forms.close")}
      </button>
    </div>
  ) : null;
}

/** Why the form was not sent. */
export function FormFailure({ state, failureRef }: { state: WebsiteFormState; failureRef: RefObject<HTMLDivElement | null> }) {
  const t = useShopCopy();
  return state.failure ? (
    <div ref={failureRef} tabIndex={-1} role="alert" className={fpAlert}>
      <FormIcon name="alert" className="size-5 text-[var(--sa-action-danger)]" />
      <div>
        <p>{t("forms.failed.title")}</p>
        <p>
          {t(
            state.failure === "tooMany"
              ? "forms.failed.tooMany"
              : state.failure === "closed"
                ? "forms.failed.closed"
                : state.failure === "already"
                  ? "forms.failed.already"
                  : state.failure === "answers"
                  ? "forms.failed.changed"
                  : "forms.failed.body",
          )}
        </p>
      </div>
    </div>
  ) : null;
}

export function FormSendButton({ form, state, className = "" }: Shared & { className?: string }) {
  const t = useShopCopy();
  const words = useFormWords(form);
  return (
    <button type="submit" className={`${fpSend} ${className}`} aria-disabled={state.busy || undefined} {...busyButtonProps(state.busy)}>
      <BusyLabel busy={state.busy} status={t("forms.sending")}>
        {state.failure ? t("forms.retry") : words.submit}
      </BusyLabel>
    </button>
  );
}

/** In the form's place before it opens, and once it is closed or took its last answer. */
export function FormNotNow({ form, moment }: { form: WebsiteForm; moment: "soon" | "closed" }) {
  const t = useShopCopy();
  const language = useShopLocale();
  const { opensAt, soonText, closedText } = form.availability ?? {};
  const date = opensAt
    ? new Intl.DateTimeFormat(language, { dateStyle: "long", timeStyle: "short" }).format(new Date(opensAt))
    : "";
  const text = moment === "soon" ? (soonText ?? t("forms.notNow.soon", { date })) : (closedText ?? t("forms.notNow.closed"));
  return (
    <div role="status" className="flex items-start gap-3">
      <FormIcon name="alert" className="mt-0.25 size-5 text-copper" />
      <p className="whitespace-pre-line" dir="auto">
        {text}
      </p>
    </div>
  );
}

/** After it was sent: thanks, the reference number, and what comes next. */
export function FormThanks({
  form,
  state,
  headingRef,
  among = false,
}: Shared & {
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** In a section or a message: the page goes on around it, so nothing leads away from it. */
  among?: boolean;
}) {
  const t = useShopCopy();
  const words = useFormWords(form);
  const file = state.next?.kind === "FILE" ? state.next : null;
  return (
    <div className="flex flex-col gap-3">
      <span className="inline-flex size-10 items-center justify-center rounded-full bg-d2-linen text-copper">
        <FormIcon name="check" />
      </span>
      <div>
        <h2 ref={headingRef} tabIndex={-1} className={fpHeading}>
          <bdi>{words.thanksTitle}</bdi>
        </h2>
        <p className="mt-0.5 max-w-120 whitespace-pre-line text-d2-cocoa" dir="auto">
          {words.thanksBody}
        </p>
      </div>
      <div className="rounded-xl bg-d2-linen px-4 py-3">
        <p className={fpNote}>{t("forms.sent.reference")}</p>
        <p className="text-title-sm leading-6.5 font-medium">
          <bdi dir="ltr">{state.reference}</bdi>
        </p>
        <p className={fpNote}>{t("forms.sent.keep")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {file ? (
          <a href={file.url} target="_blank" rel="noopener noreferrer" className={fpSend}>
            <bdi>{file.label ?? t("forms.sent.openFile")}</bdi>
          </a>
        ) : null}
        {among ? null : (
          <LocaleLink href="/" className={fpHome}>
            {t("forms.sent.home")}
          </LocaleLink>
        )}
        <button type="button" className={`${fpLink} min-h-11`} onClick={state.clear}>
          {t("forms.sent.again")}
        </button>
      </div>
    </div>
  );
}
