"use client";

import { useState, type RefObject } from "react";
import { BusyLabel, busyButtonProps } from "@/components/ui/BusyContent";
import { DecisionDialog } from "@/components/ui/DecisionDialog";
import { usePolicyLinks } from "@/features/site-pages/hooks/usePolicyLinks";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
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
import type { FormField, WebsiteForm } from "../types";
import { FormFieldControl } from "./FormFieldControl";
import { FormIcon } from "./FormIcon";

/** What the form page is made of; the page arranges them. */
type Shared = { form: WebsiteForm; state: WebsiteFormState };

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
  sayOptional,
  halfTexts,
}: Shared & {
  fields: readonly FormField[];
  className?: string;
  sayOptional?: boolean;
  /** The long texts that share a line with the question before them. */
  halfTexts?: ReadonlySet<string>;
}) {
  return (
    <div className={className} inert={state.busy}>
      {fields.map((field) => (
        <FormFieldControl
          key={field.key}
          sayOptional={sayOptional}
          halfText={halfTexts?.has(field.key)}
          field={field}
          value={state.answers[field.key]}
          file={state.files[field.key]}
          problem={state.problems[field.key]}
          maxFileBytes={form.maxFileBytes}
          onAnswer={(value) => state.answer(field, value)}
          onFile={(file) => state.addFile(field, file)}
          onLeave={() => state.checkOne(field)}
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
  return (
    <button type="submit" className={`${fpSend} ${className}`} aria-disabled={state.busy || undefined} {...busyButtonProps(state.busy)}>
      <BusyLabel busy={state.busy} status={t("forms.sending")}>
        {state.failure ? t("forms.retry") : t(`forms.submit.${form.key}`)}
      </BusyLabel>
    </button>
  );
}

/** Empties the form, once there is something to empty. */
export function FormClear({ state, onCleared }: { state: WebsiteFormState; onCleared: () => void }) {
  const t = useShopCopy();
  const [clearing, setClearing] = useState(false);
  return (
    <div>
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
            onCleared();
          },
        }}
        secondary={{ label: t("forms.close"), onClick: () => setClearing(false) }}
        onDismiss={() => setClearing(false)}
      />
    </div>
  );
}

/** After it was sent: thanks, the reference number, and what comes next. */
export function FormThanks({ form, state, headingRef }: Shared & { headingRef: RefObject<HTMLHeadingElement | null> }) {
  const t = useShopCopy();
  return (
    <div className="flex flex-col gap-3">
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
        <LocaleLink href="/" className={fpHome}>
          {t("forms.sent.home")}
        </LocaleLink>
        <button type="button" className={`${fpLink} min-h-11`} onClick={state.clear}>
          {t("forms.sent.again")}
        </button>
      </div>
    </div>
  );
}
