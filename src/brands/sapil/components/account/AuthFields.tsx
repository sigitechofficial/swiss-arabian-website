"use client";

import { forwardRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import type { AuthNotice } from "@/features/auth/hooks/useAuthForms";
import { Field } from "../../ui";
import { useSapilCopy } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className" | "prefix">;

/** Password field with a show / hide eye inside the box. */
export const PasswordField = forwardRef<
  HTMLInputElement,
  InputProps & { id: string; label: ReactNode; error?: ReactNode }
>(function PasswordField({ id, label, error, ...input }, ref) {
  const t = useSapilCopy();
  const [visible, setVisible] = useState(false);
  // An eye inside the box (owner 2026-12-30: no "Show password" text link); its name says what it does.
  return (
    <Field
      ref={ref}
      {...input}
      id={id}
      label={label}
      type={visible ? "text" : "password"}
      error={error}
      end={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-controls={id}
          aria-pressed={visible}
          aria-label={visible ? t("account.hidePassword") : t("account.showPassword")}
          title={visible ? t("account.hidePassword") : t("account.showPassword")}
          className="grid size-[40px] place-items-center rounded-full text-sapil-ink-2 [transition:color_.2s] hover:text-sapil-ink focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sapil-accent"
        >
          {visible ? <EyeOff size={18} strokeWidth={1.6} aria-hidden="true" /> : <Eye size={18} strokeWidth={1.6} aria-hidden="true" />}
        </button>
      }
    />
  );
});

/** One-time code input (6 digits). */
export const CodeField = forwardRef<HTMLInputElement, InputProps & { id: string; label: ReactNode; error?: ReactNode }>(
  function CodeField({ id, label, error, ...input }, ref) {
    return (
      <Field
        ref={ref}
        {...input}
        id={id}
        label={label}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        dir="ltr"
        inputClassName="tracking-[.3em] text-center !text-[16px]"
        error={error}
      />
    );
  },
);

const NOTICE_KEYS: Record<Exclude<AuthNotice, "chooseCountry">, SapilCopyKey> = {
  codeSent: "account.noticeCodeSent",
  codeResent: "account.noticeCodeResent",
  signupCodesSent: "account.noticeSignupCodesSent",
  accountFound: "account.noticeAccountFound",
  signedUp: "account.noticeSignedUp",
  signedIn: "account.noticeSignedIn",
  emailVerifiedSignedIn: "account.noticeEmailVerifiedSignedIn",
  signedInNotConnected: "account.noticeSignedInNotConnected",
  emailVerifiedSignIn: "account.noticeEmailVerifiedSignIn",
  resetCodeSent: "account.noticeResetCodeSent",
  passwordUpdated: "account.noticePasswordUpdated",
};

/** Auth hook feedback shown inline (announced) instead of toasts. */
export function useAuthMessages() {
  const t = useSapilCopy();
  const [message, setMessage] = useState<{ tone: "error" | "ok"; text: string } | null>(null);
  return {
    message,
    clear: () => setMessage(null),
    feedback: {
      ownSignInLine: true,
      onTry: () => setMessage(null),
      onNotice: (notice: AuthNotice) =>
        setMessage(
          notice === "chooseCountry"
            ? { tone: "error", text: t("account.authErrCountry") }
            : { tone: "ok", text: t(NOTICE_KEYS[notice]) },
        ),
      onError: (error: unknown) => setMessage({ tone: "error", text: getUserFacingErrorMessage(error) }),
    },
  };
}
