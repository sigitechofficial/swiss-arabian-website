"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { isValidMobile } from "@/components/ui/phone/usePhoneNumberField";
import { sendFailure, sendWebsiteForm, type SendFailure } from "../api/websiteForm.service";
import { adFormSent } from "@/lib/analytics/adEvents";
import { googleFormSent } from "@/lib/analytics/googleEvents";
import { localizeHref } from "@/lib/i18n/localePath";
import type { AnswerProblem, FormAnswers, FormField, FormFiles, FormNext, FormProblems, WebsiteForm } from "../types";
import {
  answersToSend,
  askedFields,
  clearDraft,
  filesProblem,
  formParts,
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

function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  if (!(key in record)) return record;
  const { [key]: _dropped, ...rest } = record;
  return rest;
}

/**
 * A website form as the person fills it in: every part open at once and one button that checks everything,
 * then sends. Answers (never files) stay in this tab until they are sent.
 */
export function useWebsiteForm({
  form,
  zoneCode,
  language,
  onSent,
}: {
  form: WebsiteForm;
  zoneCode: string;
  language: string;
  onSent?: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [answers, setAnswers] = useState<FormAnswers>({});
  const [files, setFiles] = useState<FormFiles>({});
  const [problems, setProblems] = useState<FormProblems>({});
  const [kept, setKept] = useState<"answers" | "noFiles" | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<SendFailure["kind"] | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [next, setNext] = useState<FormNext | null>(null);
  /** Goes up when the form or its problems must be brought into view (and focused). */
  const [attention, setAttention] = useState<{ to: "start" | "problems" | "failure"; turn: number } | null>(null);
  const requestId = useRef<string | null>(null);
  const extra = useRef("");

  const asked = useMemo(() => askedFields(form, answers), [form, answers]);
  const { parts, consents } = useMemo(() => formParts(form, asked), [form, asked]);

  const look = (to: "start" | "problems" | "failure") => setAttention((now) => ({ to, turn: (now?.turn ?? 0) + 1 }));
  const check = (fields: readonly FormField[]) => problemsOf(fields, answers, files, isValidMobile);

  // Answers of this tab from before a reload or a visit to another page. After the first paint: the
  // server cannot know them, and the page must match what it drew. Once: a form read again while it is
  // being filled in keeps what is on the page.
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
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
      adFormSent(form.key);
      googleFormSent(form.key);
      setReference(result.reference);
      onSent?.();
      setNext(result.next ?? null);
      look("start");
      // The page staff chose. The thank-you stands here meanwhile, and stays when the page does not open.
      if (result.next?.kind === "PAGE") {
        if (result.next.url.startsWith("/")) router.push(localizeHref(result.next.url, pathname));
        else window.location.assign(result.next.url);
      }
    } catch (error) {
      const why = sendFailure(error);
      setFailure(why.kind);
      look("failure");
      if (why.kind === "answers") {
        setProblems(why.problems);
        // About a question this form does not have: staff changed the form since. Read it again; the
        // answers stay.
        if (Object.keys(why.problems).some((key) => !asked.has(key))) router.refresh();
        if (Object.keys(why.problems).some((key) => asked.has(key))) look("problems");
      }
    } finally {
      setBusy(false);
    }
  }

  return {
    answers,
    files,
    problems,
    parts,
    consents,
    busy,
    failure,
    reference,
    next,
    kept,
    attention,
    dismissKept: () => setKept(null),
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
    /** Files chosen for a question, added to those it has. */
    addFiles(field: FormField, chosen: File[]): AnswerProblem | null {
      touched.current = true;
      requestId.current = null;
      setFailure(null);
      const problem = filesProblem(form, field, chosen, files);
      if (problem) {
        setProblems((now) => ({ ...now, [field.key]: problem }));
        return problem;
      }
      setProblems((now) => without(now, field.key));
      setFiles((now) => ({ ...now, [field.key]: [...(now[field.key] ?? []), ...chosen] }));
      return null;
    },
    removeFile(field: FormField, file: File) {
      touched.current = true;
      requestId.current = null;
      setFailure(null);
      setProblems((now) => without(now, field.key));
      setFiles((now) => {
        const left = (now[field.key] ?? []).filter((other) => other !== file);
        return left.length ? { ...now, [field.key]: left } : without(now, field.key);
      });
    },
    /** Leaving a field that was filled in, also when it was emptied again: say at once when it is not right. */
    checkOne(field: FormField) {
      if (isBlank(field, answers, files) && !(field.key in answers)) return;
      const problem = check([field])[field.key];
      if (problem) setProblems((now) => ({ ...now, [field.key]: problem }));
    },
    /** The form's one button. */
    checkAndSend() {
      if (busy) return;
      const found = check([...parts.flatMap((part) => part.fields), ...consents]);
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
      setKept(null);
      setFailure(null);
      setReference(null);
      setNext(null);
      look("start");
    },
  };
}

export type WebsiteFormState = ReturnType<typeof useWebsiteForm>;
