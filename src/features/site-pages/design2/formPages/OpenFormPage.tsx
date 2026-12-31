"use client";

import { useEffect, useRef, useState } from "react";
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
import { useFormAttention } from "@/features/website-forms/hooks/useFormAttention";
import { useSteadyPage } from "@/features/website-forms/hooks/useSteadyPage";
import { useWebsiteForm } from "@/features/website-forms/hooks/useWebsiteForm";
import type { FormField } from "@/features/website-forms/types";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { fpFieldsTwo, fpHeading, fpLink, fpNote, fpPage, fpPartTitle, fpSheet } from "@/styles/formPageChrome";
import { FormPageExtras, FormPagePhoto, FormPageTitle, FormPageTrail, type FormPageProps } from "./FormPageParts";
import { useFitsScreen, useUnderChat } from "./useFormPlace";

/** A question nobody has to answer. One that an earlier answer brings up is not hidden: it must appear by itself. */
const isExtra = (field: FormField) => !field.required && !field.showWhen;

/**
 * Option 1 without steps (owner, 2026-12-31: "why they need to continue after every step?"): the picture
 * and the page's words at one side, the whole form open at the other, and one button, Send, right under
 * the consent. `cards`: a white card for each part, its number a tick once it is complete. Otherwise one
 * white card with small part titles, and the optional questions behind one link.
 */
function OpenFormPage({ cards, form, zoneCode, hero, small, others }: FormPageProps & { cards: boolean }) {
  const t = useShopCopy();
  const state = useWebsiteForm({ form, zoneCode, language: useShopLocale() });
  const { steps, consents, problems } = state;

  const extras = cards ? [] : steps.flatMap((part) => part.fields.filter(isExtra));
  const [askedForMore, setAskedForMore] = useState(false);
  const moreTitle = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // The link is gone: its title takes the focus, so Tab goes on with the first question under it.
    if (askedForMore) moreTitle.current?.focus({ preventScroll: true });
  }, [askedForMore]);
  const more = askedForMore || extras.some((field) => problems[field.key] || !state.isBlank(field));
  const parts = steps
    .map((part) => ({ ...part, fields: cards ? part.fields : part.fields.filter((field) => !isExtra(field)) }))
    .filter((part) => part.fields.length > 0);

  // In the order of the page, so the first is the one nearest its top.
  const wrong = [...parts.flatMap((part) => part.fields), ...extras, ...consents].filter((field) => problems[field.key]);
  const { panel, heading, failure } = useFormAttention(state.attention, wrong[0]?.key);
  const steady = useSteadyPage();
  const side = useRef<HTMLDivElement>(null);
  const fits = useFitsScreen(side);
  const underChat = useUnderChat(panel);

  // Said aloud: questions an answer has just brought up, and on Send what is missing.
  const appeared = useRef<HTMLParagraphElement>(null);
  const missing = useRef<HTMLParagraphElement>(null);
  const known = useRef({ steps, kept: state.kept });
  useEffect(() => {
    const before = known.current;
    known.current = { steps, kept: state.kept };
    // Answers put back from earlier are not news.
    if (!appeared.current || before.steps === steps || before.kept !== state.kept) return;
    const had = new Set(before.steps.flatMap((part) => part.fields.map((field) => field.key)));
    const fresh = steps.flatMap((part) => part.fields).filter((field) => !had.has(field.key));
    appeared.current.textContent = fresh.map((field) => field.label).join(", ");
  }, [steps, state.kept]);
  const said = useRef(0);
  const { attention } = state;
  const missingText = wrong.length
    ? `${t("forms.problems", { count: wrong.length })}: ${wrong
        .map((field) => (field.type === "CONSENT" ? t("forms.review.consent") : field.label))
        .join(", ")}`
    : "";
  useEffect(() => {
    if (!attention || said.current === attention.turn || !missing.current) return;
    said.current = attention.turn;
    missing.current.textContent = attention.to === "problems" ? missingText : "";
  }, [attention, missingText]);

  const fieldsLook = cards ? fpFieldsTwo : `${fpFieldsTwo} [&>div]:pb-2`;

  return (
    <div className={`${fpPage} tracking-normal`} data-quiet-form data-form-under-chat={underChat || undefined}>
      <div className="d2-gutter">
        <FormPageTrail title={hero.title} />
        <div className="grid grid-cols-1 items-start gap-x-8 gap-y-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <div
            ref={side}
            data-fits={fits || undefined}
            className="top-[calc(var(--site-header-h,9.25rem)+1rem)] max-lg:contents lg:grid lg:gap-4 lg:data-fits:sticky"
          >
            <header className="grid content-start gap-3 max-lg:order-1">
              {/* On a laptop with a low screen the picture gives way, so the column still fits. */}
              <FormPagePhoto
                hero={hero}
                width={352}
                sizes="(min-width: 1024px) 352px, 100vw"
                className="h-32 w-full rounded-2xl object-[50%_40%] md:h-48 lg:h-[clamp(8rem,calc(75vh-26.5rem),16.5rem)]"
              />
              <FormPageTitle hero={hero} />
            </header>
            <div className="grid content-start gap-5 max-lg:order-3">
              <FormPageExtras sections={small.filter((section) => section.type !== "LINK_CARDS")} />
            </div>
          </div>

          <div ref={panel} className="min-w-0 max-lg:order-2">
            {state.reference ? (
              <div className={fpSheet}>
                <FormThanks form={form} state={state} headingRef={heading} />
              </div>
            ) : (
              <form
                noValidate
                aria-label={t(`forms.railTitle.${form.key}`)}
                // The page is held still by useSteadyPage; the browser's own way would move it twice.
                className={`grid grid-cols-1 [overflow-anchor:none] ${cards ? "gap-2" : `gap-3 ${fpSheet}`}`}
                onSubmit={(event) => {
                  event.preventDefault();
                  state.sendAll();
                }}
                {...steady}
              >
                <FormKept state={state} />
                <p className={`${fpNote} ${cards ? "px-4 pb-1 md:px-6" : ""}`}>{t("forms.allNeeded")}</p>
                {parts.map((part, index) => {
                  const done = cards && state.isFilled(part.key);
                  const title = (
                    <h2 className={cards ? fpHeading : fpPartTitle} dir="auto">
                      {done ? (
                        <>
                          <span aria-hidden="true">{part.title}</span>
                          <span className="sr-only">{t("forms.stepDone", { step: part.title })}</span>
                        </>
                      ) : (
                        part.title
                      )}
                    </h2>
                  );
                  const intro = part.intro ? (
                    <p className={cards ? "text-d2-cocoa" : fpNote} dir="auto">
                      {part.intro}
                    </p>
                  ) : null;
                  return (
                    <section key={part.key} className={cards ? `${fpSheet} pb-1 md:pb-3` : ""}>
                      {cards ? (
                        <div className="mb-3 flex gap-3">
                          <span
                            aria-hidden="true"
                            className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full text-label font-medium ${done ? "bg-copper text-white" : "bg-d2-linen text-copper"}`}
                          >
                            {done ? <FormIcon name="check" className="size-4" strokeWidth={1.8} /> : index + 1}
                          </span>
                          <div className="min-w-0">
                            {title}
                            {intro}
                          </div>
                        </div>
                      ) : (
                        <div className="mb-2 flex flex-wrap items-baseline gap-x-3">
                          {title}
                          {intro}
                        </div>
                      )}
                      <FormQuestions form={form} state={state} fields={part.fields} className={fieldsLook} />
                    </section>
                  );
                })}
                {extras.length ? (
                  more ? (
                    <section>
                      <h2
                        className={`${fpPartTitle} mb-2`}
                        tabIndex={-1}
                        ref={moreTitle}
                      >
                        {t("moreDetails.title")}
                      </h2>
                      <FormQuestions form={form} state={state} fields={extras} className={fieldsLook} />
                    </section>
                  ) : (
                    <button
                      type="button"
                      className={`${fpLink} -my-2 min-h-11 justify-self-start`}
                      aria-expanded={false}
                      onClick={() => setAskedForMore(true)}
                    >
                      {t("moreDetails.title")}
                    </button>
                  )
                ) : null}
                <section aria-label={t("forms.review.consent")} className={cards ? `${fpSheet} md:py-4` : ""}>
                  <FormQuestions form={form} state={state} fields={consents} className="grid" />
                  <FormTrap state={state} />
                  <div className="mt-1 grid gap-2.5">
                    <FormTrouble state={state} wrong={wrong} failureRef={failure} />
                    <FormNextButton form={form} state={state} whole className="max-md:w-full md:min-w-52 md:justify-self-start" />
                  </div>
                </section>
                <FormKeptHere
                  state={state}
                  className={`flex flex-wrap items-center gap-x-4 ${cards ? "px-4 md:px-6" : ""}`}
                  onCleared={() => setAskedForMore(false)}
                />
                <p ref={appeared} role="status" className="sr-only" />
                <p ref={missing} role="alert" className="sr-only" />
              </form>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-5 pt-5 md:pt-6">
          <FormPageExtras sections={small.filter((section) => section.type === "LINK_CARDS")} across />
        </div>
      </div>
      {others}
    </div>
  );
}

/** Option 1A: every part a white card, all of them open. */
export function OpenCardsFormPage(props: FormPageProps) {
  return <OpenFormPage {...props} cards />;
}

/** Option 1B: the whole form in one white card. */
export function OneCardFormPage(props: FormPageProps) {
  return <OpenFormPage {...props} cards={false} />;
}
