"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isValidMobile } from "@/components/ui/phone/usePhoneNumberField";
import { sendFailure, sendWebsiteForm, type SendFailure } from "../api/websiteForm.service";
import type { AnswerProblem, FormAnswers, FormField, FormFiles, FormProblems, WebsiteForm } from "../types";
import {
  answersToSend,
  askedFields,
  clearDraft,
  fileProblem,
  formSteps,
  isBlank,
  problemsOf,
  readDraft,
  saveDraft,
} from "../utils/formAnswers";

/** Also where the browser has no `randomUUID` (a phone opening the site without https). */
function newRequestId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

/** The last page: read the answers through, agree, send. */
export const REVIEW_STEP = "review";

type HistoryStep = { websiteFormStep?: string };

function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  if (!(key in record)) return record;
  const { [key]: _dropped, ...rest } = record;
  return rest;
}

/**
 * A website form as the person fills it in: one section a page, a last page to check and send. The
 * browser's Back goes to the page before; answers (never files) stay in this tab until they are sent.
 */
export function useWebsiteForm({ form, zoneCode, language }: { form: WebsiteForm; zoneCode: string; language: string }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<FormAnswers>({});
  const [files, setFiles] = useState<FormFiles>({});
  const [problems, setProblems] = useState<FormProblems>({});
  const [chosenStep, setChosenStep] = useState<string | null>(null);
  const [reached, setReached] = useState<ReadonlySet<string>>(new Set());
  const [kept, setKept] = useState<"answers" | "noFiles" | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<SendFailure["kind"] | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  /** Goes up when the page or its problems must be brought into view (and focused). */
  const [attention, setAttention] = useState<{ to: "step" | "problems" | "failure"; turn: number } | null>(null);
  const requestId = useRef<string | null>(null);
  const extra = useRef("");

  const asked = useMemo(() => askedFields(form, answers), [form, answers]);
  const { steps, consents } = useMemo(() => formSteps(form, asked), [form, asked]);
  const stepKeys = useMemo(() => [...steps.map((step) => step.key), REVIEW_STEP], [steps]);
  const stepKey = chosenStep && stepKeys.includes(chosenStep) ? chosenStep : stepKeys[0];
  const step = steps.find((item) => item.key === stepKey) ?? null;
  const editing = Boolean(step) && reached.has(REVIEW_STEP);

  const look = useCallback((to: "step" | "problems" | "failure") => {
    setAttention((now) => ({ to, turn: (now?.turn ?? 0) + 1 }));
  }, []);
  const check = (fields: readonly FormField[]) => problemsOf(fields, answers, files, isValidMobile);

  // Answers of this tab from before a reload or a visit to another page. After the first paint: the
  // server cannot know them, and the page must match what it drew. Once: a form read again while it is
  // being filled in keeps what is on the page.
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    // A reload starts at the first page: the browser's place must say so too, or Back goes wrong.
    if ((window.history.state as HistoryStep | null)?.websiteFormStep)
      window.history.replaceState({ ...window.history.state, websiteFormStep: undefined }, "");
    const draft = readDraft(form);
    if (!draft) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from this tab's storage
    setAnswers(draft.answers);
    setKept(draft.hadFiles ? "noFiles" : "answers");
  }, [form]);

  const touched = useRef(false);
  const saving = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!touched.current || reference) return;
    const timer = window.setTimeout(() => saveDraft(form, { answers, hadFiles: Object.keys(files).length > 0 }), 200);
    saving.current = timer;
    return () => window.clearTimeout(timer);
  }, [form, answers, files, reference]);

  /** Also stops a save still waiting: on a slow phone it wrote the answers back after they were sent. */
  const forgetDraft = () => {
    window.clearTimeout(saving.current);
    clearDraft(form);
  };

  const goTo = useCallback(
    (key: string, { remember = true } = {}) => {
      if (remember) {
        // Each page is a place the browser's Back returns to; the address stays the same. The form brings
        // the page's heading into view itself: the browser's old scroll position would hide it.
        window.history.scrollRestoration = "manual";
        if (!(window.history.state as HistoryStep | null)?.websiteFormStep)
          window.history.replaceState({ ...window.history.state, websiteFormStep: stepKey }, "");
        window.history.pushState({ ...window.history.state, websiteFormStep: key }, "");
      }
      setChosenStep(key);
      setReached((now) => new Set([...now, stepKey, key]));
      setFailure(null);
      setKept(null);
      look("step");
    },
    [look, stepKey],
  );

  // Other pages of the shop keep the browser's own scroll position.
  useEffect(
    () => () => {
      window.history.scrollRestoration = "auto";
    },
    [],
  );

  const sent = Boolean(reference);
  useEffect(() => {
    if (sent) return;
    const onBack = (event: PopStateEvent) => {
      const key = (event.state as HistoryStep | null)?.websiteFormStep;
      if (!key) return;
      // On its way to the server: stay on this page.
      if (busy) window.history.pushState({ ...window.history.state, websiteFormStep: stepKey }, "");
      else goTo(key, { remember: false });
    };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, [busy, goTo, sent, stepKey]);

  /** The first page with a question still open or wrong. */
  const firstOpenStep = () => steps.find((item) => Object.keys(check(item.fields)).length > 0);

  const refuse = (key: string, found: FormProblems) => {
    if (key !== stepKey) goTo(key);
    setProblems(found);
    look("problems");
  };

  async function send() {
    if (busy) return;
    setBusy(true);
    setFailure(null);
    requestId.current ??= newRequestId();
    const sending = Object.fromEntries(Object.entries(files).filter(([key]) => asked.has(key)));
    try {
      const result = await sendWebsiteForm({
        key: form.key,
        requestId: requestId.current,
        zoneCode,
        language,
        answers: answersToSend(form, answers),
        files: sending,
        extra: extra.current,
      });
      forgetDraft();
      setReference(result.reference);
      look("step");
    } catch (error) {
      const why = sendFailure(error);
      setFailure(why.kind);
      look("failure");
      if (why.kind === "answers") {
        setProblems(why.problems);
        // About a question this page does not have: staff changed the form since. Read it again; the
        // answers stay.
        if (Object.keys(why.problems).some((key) => !asked.has(key))) router.refresh();
        const at = steps.find((item) => item.fields.some((field) => why.problems[field.key]));
        if (at) {
          setChosenStep(at.key);
          look("problems");
        }
      }
    } finally {
      setBusy(false);
    }
  }

  return {
    answers,
    files,
    problems,
    steps,
    consents,
    stepKey,
    /** The page's section; null on the last page. */
    step,
    stepKeys,
    editing,
    busy,
    failure,
    reference,
    kept,
    attention,
    hasAnswers: Object.keys(answers).length > 0 || Object.keys(files).length > 0,
    dismissKept: () => setKept(null),
    /** Pages already seen can be opened again from the list of steps. */
    canOpen: (key: string) => key !== stepKey && reached.has(key),
    isDone: (key: string) => {
      const item = steps.find((s) => s.key === key);
      return Boolean(item) && key !== stepKey && reached.has(key) && Object.keys(check(item!.fields)).length === 0;
    },
    /** For a form that shows every part at once: this part has answers and nothing missing or wrong. */
    isFilled: (key: string) => {
      const fields = steps.find((item) => item.key === key)?.fields ?? [];
      return fields.some((field) => !isBlank(field, answers, files)) && Object.keys(check(fields)).length === 0;
    },
    isBlank: (field: FormField) => isBlank(field, answers, files),
    setExtra: (value: string) => {
      extra.current = value;
    },
    answer(field: FormField, value: string | string[]) {
      touched.current = true;
      // Changed answers are a new form: a retry must not bring back what was sent before.
      requestId.current = null;
      setAnswers((now) => ({ ...now, [field.key]: value }));
      setProblems((now) => without(now, field.key));
      setFailure(null);
    },
    addFile(field: FormField, file: File | null): AnswerProblem | null {
      touched.current = true;
      requestId.current = null;
      setFailure(null);
      const problem = file ? fileProblem(field, file, form.maxFileBytes) : null;
      if (problem) {
        setProblems((now) => ({ ...now, [field.key]: problem }));
        return problem;
      }
      setProblems((now) => without(now, field.key));
      setFiles((now) => (file ? { ...now, [field.key]: file } : without(now, field.key)));
      return null;
    },
    /** Leaving a field that has something in it: say at once when it is not right. */
    checkOne(field: FormField, { emptied = false } = {}) {
      // `emptied`: also when it was filled in and is empty again. One nobody touched yet is left alone.
      if (isBlank(field, answers, files) && !(emptied && field.key in answers)) return;
      const problem = check([field])[field.key];
      if (problem) setProblems((now) => ({ ...now, [field.key]: problem }));
    },
    openStep(key: string) {
      if (!busy) goTo(key);
    },
    back() {
      const at = stepKeys.indexOf(stepKey);
      if (!busy && at > 0) goTo(stepKeys[at - 1]);
    },
    /** The page's main button: check this page, then the next one, the last one, or send. */
    proceed() {
      if (busy) return;
      const found = check(step ? step.fields : consents);
      if (Object.keys(found).length) {
        refuse(stepKey, found);
        return;
      }
      setProblems({});
      const at = stepKeys.indexOf(stepKey);
      const open = firstOpenStep();
      // A changed answer can open a question on another page.
      if (open && (editing || !step)) {
        refuse(open.key, check(open.fields));
        return;
      }
      if (step) goTo(editing ? REVIEW_STEP : stepKeys[at + 1]);
      else void send();
    },
    /** The one button of a form that shows every part at once: check everything, then send. */
    sendAll() {
      if (busy) return;
      const found = check([...steps.flatMap((item) => item.fields), ...consents]);
      setProblems(found);
      if (Object.keys(found).length) look("problems");
      else void send();
    },
    clear() {
      forgetDraft();
      touched.current = false;
      requestId.current = null;
      setAnswers({});
      setFiles({});
      setProblems({});
      setReached(new Set());
      setKept(null);
      setFailure(null);
      setReference(null);
      setChosenStep(null);
      look("step");
    },
  };
}

export type WebsiteFormState = ReturnType<typeof useWebsiteForm>;
