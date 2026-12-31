"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fieldId } from "@/features/website-forms/components/FormFieldControl";
import { FormIcon } from "@/features/website-forms/components/FormIcon";
import {
  FormKept,
  FormKeptHere,
  FormNextButton,
  FormQuestions,
  FormThanks,
  FormTrap,
  FormTrouble,
} from "@/features/website-forms/components/FormParts";
import { useOpenForm, useOpenFormVoice } from "@/features/website-forms/hooks/useOpenForm";
import type { FormField, FormSection } from "@/features/website-forms/types";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  fpFieldsTwo,
  fpLink,
  fpMissing,
  fpPartTitle,
  fpPlainPage,
  fpPlainTitle,
  fpSheet,
} from "@/styles/formPageChrome";
import { firstSentence } from "./firstSentence";
import { FormPagePhoto, FormPageTrail, type FormPageProps } from "./FormPageParts";
import { useFitsScreen, useUnderChat } from "./useFormPlace";

/**
 * A question nobody has to answer waits behind "Optional details". Not one that a given answer in the same part
 * brings up ("Which brands?" after "Yes"): away from that answer nobody would know what it asks.
 */
const isExtra = (field: FormField, part: FormSection) =>
  !field.required &&
  !(field.showWhen && !field.showWhen.in.includes("*") && part.fields.some((other) => other.key === field.showWhen?.field));

/**
 * One list, two questions a line: the groups draw no box of their own (`contents`), so a line may hold the
 * last question of one and the first of the next, and no half line stays empty between them.
 */
const groupLook = "contents [&>div]:pb-2";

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
 * Option 1B: the whole form in one white card, with as few words as it can do with (owner, 2026-12-31:
 * "Reduce text"): the picture, the title and one sentence; one label a field; only the questions that need
 * an answer. The page's facts, steps and links, and the parts' introductions, stay in the admin, not shown.
 */
export function OneCardFormPage({ form, zoneCode, hero, others }: FormPageProps) {
  const t = useShopCopy();
  const language = useShopLocale();
  const { state, steady } = useOpenForm(form, zoneCode, language);
  const { steps, consents, problems } = state;

  const { parts, extras } = useMemo(
    () => ({
      parts: steps
        .map((part) => ({ ...part, fields: part.fields.filter((field) => !isExtra(field, part)) }))
        .filter((part) => part.fields.length > 0),
      extras: steps.flatMap((part) => part.fields.filter((field) => isExtra(field, part))),
    }),
    [steps],
  );
  const [askedForMore, setAskedForMore] = useState(false);
  const more = askedForMore || extras.some((field) => problems[field.key] || !state.isBlank(field));
  const moreTitle = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // The link is gone: its title takes the focus, so Tab goes on with the first question under it.
    if (askedForMore) moreTitle.current?.focus({ preventScroll: true });
  }, [askedForMore]);

  const fields = useMemo(
    () => [...parts.flatMap((part) => part.fields), ...(more ? extras : []), ...consents],
    [parts, extras, more, consents],
  );
  const halfTexts = useMemo(
    () => new Set([...halfLineTexts(parts.flatMap((part) => part.fields)), ...halfLineTexts(extras)]),
    [parts, extras],
  );
  const wrong = fields.filter((field) => problems[field.key]);
  const missingText = wrong.length
    ? t(wrong.every((field) => problems[field.key] === "REQUIRED") ? "forms.short.missing" : "forms.problems", {
        count: wrong.length,
      })
    : "";
  const { panel, heading, failure, appeared, missing } = useOpenFormVoice(state, fields, missingText);
  const side = useRef<HTMLElement>(null);
  const fits = useFitsScreen(side);
  const underChat = useUnderChat(panel);
  const goToFirst = () => {
    const field = document.getElementById(fieldId(wrong[0].key));
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center" });
  };

  return (
    <div className={`${fpPlainPage} tracking-normal`} data-quiet-form data-plain-form data-form-under-chat={underChat || undefined}>
      <div className="d2-gutter">
        <FormPageTrail title={hero.title} />
        <div className="grid grid-cols-1 items-start gap-x-8 gap-y-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <header
            ref={side}
            data-fits={fits || undefined}
            className="top-[calc(var(--site-header-h,9.25rem)+1rem)] grid gap-3 lg:data-fits:sticky"
          >
            <FormPagePhoto
              hero={hero}
              width={352}
              sizes="(min-width: 1024px) 352px, 100vw"
              className="h-32 w-full rounded-2xl object-[50%_40%] md:h-48 lg:h-[clamp(8rem,calc(75vh-22rem),16.5rem)]"
            />
            <div>
              <h1 className={fpPlainTitle}>
                <bdi>{hero.title}</bdi>
              </h1>
              {hero.intro ? (
                <p className="mt-0.5 text-d2-cocoa">
                  <bdi>{firstSentence(hero.intro, language)}</bdi>
                </p>
              ) : null}
            </div>
          </header>

          <div ref={panel} className="min-w-0">
            {state.reference ? (
              <div className={fpSheet}>
                <FormThanks form={form} state={state} headingRef={heading} />
              </div>
            ) : (
              <form
                noValidate
                aria-label={t(`forms.railTitle.${form.key}`)}
                // The page is held still by useSteadyPage; the browser's own way would move it twice.
                className={`grid grid-cols-1 gap-3 [overflow-anchor:none] ${fpSheet}`}
                onSubmit={(event) => {
                  event.preventDefault();
                  state.sendAll();
                }}
                {...steady}
              >
                {/* Answers that are back speak for themselves; a file that is not must be said. */}
                {state.kept === "noFiles" ? <FormKept state={state} /> : null}
                <div className={fpFieldsTwo}>
                  {parts.map((part) => (
                    // The groups' titles are heard, not seen: the questions say the same again (owner, 2026-12-31).
                    <div key={part.key} role="group" aria-labelledby={`form-part-${part.key}`} className="contents">
                      <h2 id={`form-part-${part.key}`} className="sr-only" dir="auto">
                        {part.title}
                      </h2>
                      <FormQuestions
                        form={form}
                        state={state}
                        fields={part.fields}
                        className={groupLook}
                        plain
                        sayOptional
                        halfTexts={halfTexts}
                      />
                    </div>
                  ))}
                </div>
                {extras.length ? (
                  more ? (
                    <section>
                      <h2 className={`${fpPartTitle} mb-1.5`} tabIndex={-1} ref={moreTitle}>
                        {t("forms.short.extras")}
                      </h2>
                      <div className={fpFieldsTwo}>
                        <FormQuestions form={form} state={state} fields={extras} className={groupLook} plain halfTexts={halfTexts} />
                      </div>
                    </section>
                  ) : (
                    <button
                      type="button"
                      className={`${fpLink} -my-2 min-h-11 justify-self-start`}
                      aria-expanded={false}
                      onClick={() => setAskedForMore(true)}
                    >
                      {t("forms.short.extras")}
                    </button>
                  )
                ) : null}
                <section aria-label={t("forms.review.consent")}>
                  <FormQuestions form={form} state={state} fields={consents} className="grid" plain />
                  <FormTrap state={state} />
                  <div className="mt-1 grid gap-1.5">
                    {missingText ? (
                      <button type="button" className={fpMissing} onClick={goToFirst}>
                        <FormIcon name="alert" className="size-4.5" />
                        {missingText}
                      </button>
                    ) : null}
                    <FormTrouble state={state} wrong={0} failureRef={failure} plain />
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                      <FormNextButton form={form} state={state} whole className="max-md:w-full md:min-w-52" />
                      <FormKeptHere state={state} plain onCleared={() => setAskedForMore(false)} />
                    </div>
                  </div>
                </section>
                <p ref={appeared} role="status" className="sr-only" />
                <p ref={missing} role="alert" className="sr-only" />
              </form>
            )}
          </div>
        </div>
      </div>
      {others}
    </div>
  );
}
