"use client";

import { createContext, useContext, type ReactNode } from "react";

/** The checkout's field problems, by form name, already in the page's language. */
const FieldErrorsContext = createContext<Readonly<Record<string, string>>>({});

export function FieldErrorsProvider({ errors, children }: { errors: Readonly<Record<string, string>>; children: ReactNode }) {
  return <FieldErrorsContext.Provider value={errors}>{children}</FieldErrorsContext.Provider>;
}

/** The id of a field's error text (stable, from its form name). */
export function fieldErrorId(name: string): string {
  return `${name}-error`;
}

/**
 * A field's error, if any, and the props that tie it to its control: aria-invalid and
 * aria-describedby pointing at the text under it (UAE-G883).
 */
export function useFieldError(name: string): {
  error: string | null;
  errorId: string;
  props: { "aria-invalid"?: true; "aria-describedby"?: string };
} {
  const error = useContext(FieldErrorsContext)[name] ?? null;
  const errorId = fieldErrorId(name);
  return { error, errorId, props: error ? { "aria-invalid": true, "aria-describedby": errorId } : {} };
}

/** All the form's field problems, by form name. */
export function useFieldErrorMap(): Readonly<Record<string, string>> {
  return useContext(FieldErrorsContext);
}

/** aria-invalid / aria-describedby for a control, from the problems map. */
export function fieldErrorProps(
  errors: Readonly<Record<string, string>>,
  name: string,
): { "aria-invalid"?: true; "aria-describedby"?: string } {
  return errors[name] ? { "aria-invalid": true, "aria-describedby": fieldErrorId(name) } : {};
}

/** The text under a field saying what to fix; nothing when the field is fine. */
export function FieldErrorText({ name, className = "" }: { name: string; className?: string }) {
  const { error, errorId } = useFieldError(name);
  if (!error) return null;
  return (
    <p id={errorId} className={`m-0 mt-1 text-caption leading-snug font-normal text-[var(--sa-action-danger)] normal-case tracking-normal ${className}`}>
      {error}
    </p>
  );
}
