import { useEffect, useRef } from "react";
import type { FormField, WebsiteForm } from "../types";
import { useFormAttention } from "./useFormAttention";
import { useSteadyPage } from "./useSteadyPage";
import { useWebsiteForm, type WebsiteFormState } from "./useWebsiteForm";

/** The form's answers with the state that goes with them, and what holds the page still. */
export function useOpenForm(form: WebsiteForm, zoneCode: string, language: string, onSent?: () => void) {
  return { state: useWebsiteForm({ form, zoneCode, language, onSent }), steady: useSteadyPage() };
}

/**
 * Where the form looks and what it says aloud. `fields`: the questions on the page, from its top down;
 * `missingText`: what stops Send, in words. `appeared` and `missing` go on two hidden live regions.
 */
export function useOpenFormVoice(state: WebsiteFormState, fields: readonly FormField[], missingText: string, scope: string) {
  const { attention, problems, kept } = state;
  const wrong = fields.filter((field) => problems[field.key]);
  const looks = useFormAttention(attention, wrong[0]?.key, scope);

  // Questions an answer has just brought up. Answers put back from earlier are not news.
  const appeared = useRef<HTMLParagraphElement>(null);
  const known = useRef({ fields, kept });
  useEffect(() => {
    const before = known.current;
    known.current = { fields, kept };
    if (!appeared.current || before.kept !== kept) return;
    const had = new Set(before.fields.map((field) => field.key));
    const fresh = fields.filter((field) => !had.has(field.key));
    if (fresh.length || before.fields.length !== fields.length) {
      appeared.current.textContent = fresh.map((field) => field.label).join(", ");
    }
  }, [fields, kept]);

  // On Send: what is missing.
  const missing = useRef<HTMLParagraphElement>(null);
  const said = useRef(0);
  useEffect(() => {
    if (!attention || said.current === attention.turn || !missing.current) return;
    said.current = attention.turn;
    missing.current.textContent = attention.to === "problems" ? missingText : "";
  }, [attention, missingText]);

  return { ...looks, appeared, missing };
}
