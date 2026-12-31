"use client";

import { useEffect, useRef, useState } from "react";
import { BusyLabel, busyButtonProps } from "@/components/ui/BusyContent";
import { DecisionDialog } from "@/components/ui/DecisionDialog";
import { usePolicyLinks } from "@/features/site-pages/hooks/usePolicyLinks";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { readingHeadingSize } from "@/styles/headingSize";
import { pillOutline } from "@/styles/siteChrome";
import {
  wfActions,
  wfBack,
  wfBar,
  wfBars,
  wfEyebrow,
  wfFields,
  wfHead,
  wfIntro,
  wfKept,
  wfLink,
  wfNext,
  wfNote,
  wfPanel,
  wfProblems,
  wfRail,
  wfRailFoot,
  wfRailRoom,
  wfRailTop,
  wfReceipt,
  wfReceiptRow,
  wfReviewPart,
  wfSent,
  wfSentMark,
  wfSheet,
  wfSheetWithRail,
  wfStep,
  wfStepAnswer,
  wfStepButton,
  wfStepNumber,
  wfSteps,
} from "@/styles/websiteFormChrome";
import { useStickyActions } from "../hooks/useStickyActions";
import { REVIEW_STEP, useWebsiteForm, type WebsiteFormState } from "../hooks/useWebsiteForm";
import type { FormField, WebsiteForm as WebsiteFormDefinition } from "../types";
import { FormFieldControl, fieldId } from "./FormFieldControl";
import { FormIcon } from "./FormIcon";
import { FormAnswerText, FormReview } from "./FormReview";

const title = `mt-1.5 ${readingHeadingSize} font-normal text-balance outline-none`;

/**
 * "Join our team" and "Become a sales partner": the questions staff set in the admin, one section a
 * page, then a last page to check and send. Answers go to the admin (Website → Forms).
 */
export function WebsiteForm({ form, zoneCode }: { form: WebsiteFormDefinition; zoneCode: string }) {
  const t = useShopCopy();
  const state = useWebsiteForm({ form, zoneCode, language: useShopLocale() });
  const [clearing, setClearing] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const failure = useRef<HTMLDivElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  useStickyActions(panel, actions, !state.reference);
  const { attention, step, stepKey, stepKeys, problems } = state;
  const at = stepKeys.indexOf(stepKey);
  const shown = step ? step.fields : state.consents;
  const wrong = shown.filter((field) => problems[field.key]);

  // A new page starts at its heading; a refused one at the first answer to look at.
  const firstWrong = wrong[0]?.key;
  const handled = useRef(0);
  useEffect(() => {
    if (!attention || handled.current === attention.turn) return;
    handled.current = attention.turn;
    if (attention.to === "problems" && firstWrong) {
      const field = document.getElementById(fieldId(firstWrong));
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: "center" });
    } else if (attention.to === "failure") {
      failure.current?.focus({ preventScroll: true });
      failure.current?.scrollIntoView({ block: "center" });
    } else {
      heading.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "start" });
    }
  }, [attention, firstWrong]);

  if (state.reference) {
    return (
      <section className="d2-gutter">
        <div ref={panel} className={wfSheet}>
          <FormSent form={form} state={state} headingRef={heading} />
        </div>
      </section>
    );
  }

  const nextLabel = !step
    ? state.failure
      ? t("forms.retry")
      : t(`forms.submit.${form.key}`)
    : state.editing
      ? t("forms.backToReview")
      : stepKeys[at + 1] === REVIEW_STEP
        ? t("forms.toReview")
        : t("forms.next");

  const control = (field: FormField) => (
    <FormFieldControl
      key={field.key}
      field={field}
      value={state.answers[field.key]}
      file={state.files[field.key]}
      problem={problems[field.key]}
      maxFileBytes={form.maxFileBytes}
      onAnswer={(value) => state.answer(field, value)}
      onFile={(file) => state.addFile(field, file)}
      onLeave={() => state.checkOne(field)}
      link={field.type === "CONSENT" ? <PrivacyLink /> : undefined}
    />
  );
  const clearButton = (className: string) =>
    state.hasAnswers ? (
      <button type="button" className={`${wfLink} min-h-11 text-label ${className}`} onClick={() => setClearing(true)}>
        {t("forms.clear")}
      </button>
    ) : null;

  return (
    <section className="d2-gutter">
      <div className={wfSheetWithRail}>
        <nav className={wfRail} aria-label={t(`forms.railTitle.${form.key}`)}>
          <div className={wfRailRoom}>
            <div className={wfRailTop}>
              <p className={wfEyebrow}>{t(`forms.railTitle.${form.key}`)}</p>
              <ol className={wfSteps}>
                {stepKeys.map((key, index) => (
                  <FormStepItem key={key} stepKey={key} number={index + 1} state={state} />
                ))}
              </ol>
            </div>
          </div>
          <div className={wfRailFoot}>
            <p>{t("forms.keptHere")}</p>
            {clearButton("")}
          </div>
        </nav>

        <div ref={panel} className={wfPanel}>
          <div className={wfBars} aria-hidden="true">
            {stepKeys.map((key, index) => (
              <span key={key} className={wfBar} aria-current={index <= at ? "step" : undefined} />
            ))}
          </div>
          <form
            noValidate
            aria-label={t(`forms.railTitle.${form.key}`)}
            onSubmit={(event) => {
              event.preventDefault();
              state.proceed();
            }}
          >
            <div className={wfHead}>
              <p id="form-step" className={wfEyebrow}>
                {t("forms.step", { step: at + 1, total: stepKeys.length })}
              </p>
              {at === 0 ? <p className={wfNote}>{t("forms.allNeeded")}</p> : null}
            </div>
            <h2 ref={heading} tabIndex={-1} aria-describedby="form-step" className={title} dir="auto">
              {step ? step.title : t("forms.review.title")}
            </h2>
            {step ? (
              step.intro ? (
                <p className={wfIntro} dir="auto">
                  {step.intro}
                </p>
              ) : null
            ) : (
              <p className={wfIntro}>{t("forms.review.intro")}</p>
            )}

            {state.kept ? (
              <div className={wfKept} role="status">
                <p>{t(state.kept === "noFiles" ? "forms.keptNoFiles" : "forms.kept")}</p>
                <button type="button" className={wfLink} onClick={state.dismissKept}>
                  {t("forms.close")}
                </button>
              </div>
            ) : null}
            {/* Each question says what is wrong under it, and the page goes to the first one. */}
            {wrong.length ? (
              <p className="sr-only" role="alert">
                {t("forms.problems", { count: wrong.length })}
              </p>
            ) : null}

            {step ? (
              <div key={step.key} className={wfFields} inert={state.busy}>
                {step.fields.map(control)}
              </div>
            ) : (
              <>
                <FormReview state={state} />
                {state.consents.length ? (
                  <section className={wfReviewPart} aria-label={t("forms.review.consent")}>
                    <h3 className="text-title-sm leading-[1.4] font-medium">{t("forms.review.consent")}</h3>
                    <div className="mt-1.5 grid gap-1" inert={state.busy}>{state.consents.map(control)}</div>
                  </section>
                ) : null}
              </>
            )}

            {/* People never see this box; a program that fills everything in gives itself away. */}
            <div className="sr-only" aria-hidden="true">
              <input
                type="text"
                name="extra_line"
                tabIndex={-1}
                autoComplete="off"
                onChange={(event) => state.setExtra(event.target.value)}
              />
            </div>
            {clearButton("mt-3 lg:hidden")}

            {state.failure ? (
              <div ref={failure} tabIndex={-1} role="alert" className={`${wfProblems} flex gap-3 outline-none`}>
                <FormIcon name="alert" className="size-5 text-[var(--sa-action-danger)]" />
                <div>
                  <p className="font-bold">{t("forms.failed.title")}</p>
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

            <div ref={actions} className={wfActions}>
              {at > 0 ? (
                <button type="button" className={wfBack} disabled={state.busy} onClick={state.back}>
                  {/* A phone shows the arrow alone; its name stays for screen readers (BUG-080). */}
                  <FormIcon name="arrow" className="size-5 rotate-180 md:hidden rtl:rotate-0" />
                  <span className="max-md:sr-only">{t("forms.back")}</span>
                </button>
              ) : null}
              <button type="submit" className={wfNext} aria-disabled={state.busy || undefined} {...busyButtonProps(state.busy)}>
                <BusyLabel busy={state.busy} status={t("forms.sending")}>
                  {nextLabel}
                </BusyLabel>
              </button>
            </div>
          </form>
        </div>
      </div>
      <DecisionDialog
        open={clearing}
        title={t("forms.clearConfirm")}
        primary={{
          label: t("forms.clear"),
          onClick: () => {
            setClearing(false);
            state.clear();
          },
        }}
        secondary={{ label: t("forms.close"), onClick: () => setClearing(false) }}
        onDismiss={() => setClearing(false)}
      />
    </section>
  );
}

function PrivacyLink() {
  const t = useShopCopy();
  const { PRIVACY } = usePolicyLinks();
  return PRIVACY ? (
    <LocaleLink href={PRIVACY} target="_blank" className={wfLink}>
      {t("forms.privacy")}
    </LocaleLink>
  ) : null;
}

/** One page in the list beside the questions: its number, or a tick once done with its main answer. */
function FormStepItem({ stepKey, number, state }: { stepKey: string; number: number; state: WebsiteFormState }) {
  const t = useShopCopy();
  const step = state.steps.find((item) => item.key === stepKey);
  const current = stepKey === state.stepKey;
  const done = state.isDone(stepKey);
  const name = step ? step.title : t("forms.review.title");
  const lead = done ? step?.fields.find((field) => !state.isBlank(field)) : undefined;
  const inside = (
    <>
      <span className={`${wfStepNumber} ${current || done ? "text-copper" : ""}`} aria-hidden="true">
        {done ? <FormIcon name="check" /> : number}
      </span>
      <span className="min-w-0">
        <span className={`block leading-[1.4] ${current ? "font-bold text-d2-espresso" : done ? "text-d2-espresso" : ""}`}>
          <bdi>{name}</bdi>
        </span>
        {lead ? (
          <span className={wfStepAnswer}>
            <FormAnswerText field={lead} state={state} />
          </span>
        ) : null}
      </span>
    </>
  );
  return (
    <li aria-current={current ? "step" : undefined}>
      {state.canOpen(stepKey) ? (
        <button
          type="button"
          className={wfStepButton}
          aria-label={done ? t("forms.stepDone", { step: name }) : undefined}
          onClick={() => state.openStep(stepKey)}
        >
          {inside}
        </button>
      ) : (
        <div className={wfStep}>{inside}</div>
      )}
    </li>
  );
}

/** After it was sent: thanks, the reference number, and what was sent. */
function FormSent({
  form,
  state,
  headingRef,
}: {
  form: WebsiteFormDefinition;
  state: WebsiteFormState;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const t = useShopCopy();
  const asked = state.steps.flatMap((step) => step.fields);
  const told = [
    asked.find((field) => field.type === "CARDS" && !state.isBlank(field)),
    asked.find((field) => field.type === "EMAIL" && !state.isBlank(field)),
  ].filter((field) => field !== undefined);
  return (
    <div className={wfSent}>
      <span className={wfSentMark}>
        <FormIcon name="check" className="size-7" />
      </span>
      <h2 ref={headingRef} tabIndex={-1} className={title}>
        {t(`forms.sent.title.${form.key}`)}
      </h2>
      <p className={wfIntro}>{t(`forms.sent.body.${form.key}`)}</p>
      <dl className={wfReceipt}>
        <div className={wfReceiptRow}>
          <dt className="text-d2-cocoa">{t("forms.sent.reference")}</dt>
          <dd className="m-0 font-medium">
            <bdi dir="ltr">{state.reference}</bdi>
          </dd>
        </div>
        {told.map((field) => (
          <div key={field.key} className={wfReceiptRow}>
            <dt className="text-d2-cocoa">
              <bdi>{field.label}</bdi>
            </dt>
            <dd className="m-0 min-w-0 font-medium wrap-anywhere">
              <FormAnswerText field={field} state={state} />
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-label text-d2-cocoa">{t("forms.sent.keep")}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <LocaleLink href="/" className={pillOutline}>
          {t("forms.sent.home")}
        </LocaleLink>
        <button type="button" className={`${wfLink} min-h-11 px-3 text-body-sm`} onClick={state.clear}>
          {t("forms.sent.again")}
        </button>
      </div>
    </div>
  );
}
