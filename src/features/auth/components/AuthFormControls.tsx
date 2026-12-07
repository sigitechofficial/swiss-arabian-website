"use client";

import { forwardRef, useId, useState, type ButtonHTMLAttributes, type InputHTMLAttributes } from "react";
import { toast } from "@/components/ui/Toaster";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";

type AuthFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
};

/**
 * The bordered box around an auth input: a visible ring while the input has focus (the input itself
 * draws no outline) and the error colour when the field is invalid (UAE-G374).
 */
function fieldBox(error: string | undefined): string {
  return `rounded-[10px] border bg-surface focus-within:ring-2 focus-within:ring-[var(--sa-border-focus)] ${
    error ? "border-[var(--sa-action-danger)]" : "border-sa-input focus-within:border-[var(--sa-border-focus)]"
  }`;
}

/** Ids of the hint and error lines an input is described by (screen readers read them with it). */
function describedBy(base: string, hint: unknown, error: string | undefined): string | undefined {
  const ids = [hint ? `${base}-hint` : null, error ? `${base}-error` : null].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

/** Text input styled to match the reference auth pages' `sa-input` fields —
 *  label above, pill-cornered bordered box, optional hint/error line below. */
export const AuthField = forwardRef<HTMLInputElement, AuthFieldProps>(function AuthField(
  { label, error, hint, id, className, ...props },
  ref,
) {
  const messageId = useId();
  return (
    <div className="flex w-full flex-col gap-1">
      <label htmlFor={id} className="text-[12px] font-normal leading-normal text-sa-secondary">
        {label}
      </label>
      <div className={fieldBox(error)}>
        <input
          ref={ref}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(messageId, hint, error)}
          className={`block w-full appearance-none border-0 bg-transparent px-4 py-2.5 text-sm font-normal text-sa-primary shadow-none outline-none ring-0 placeholder:text-sa-muted focus:outline-none focus:ring-0 focus-visible:outline-none sm:text-[12.5px] ${className ?? ""}`}
          {...props}
        />
      </div>
      {hint ? (
        <p id={`${messageId}-hint`} className="text-[11px] leading-normal text-sa-secondary">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${messageId}-error`} role="alert" className="text-[11px] leading-normal text-[var(--sa-action-danger)]">
          {error}
        </p>
      ) : null}
    </div>
  );
});

/** Same shell as `AuthField` plus the eye-toggle button that reveals the
 *  password value, matching the reference's `eye-outline.svg` icon button. */
export const AuthPasswordField = forwardRef<HTMLInputElement, AuthFieldProps>(function AuthPasswordField(
  { label, error, id, className, ...props },
  ref,
) {
  const [visible, setVisible] = useState(false);
  const t = useShopCopy();
  const messageId = useId();

  return (
    <div className="flex w-full flex-col gap-1">
      <label htmlFor={id} className="text-[12px] font-normal leading-normal text-sa-secondary">
        {label}
      </label>
      <div className={`flex items-center ${fieldBox(error)}`}>
        <input
          ref={ref}
          id={id}
          type={visible ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(messageId, null, error)}
          className={`min-w-0 flex-1 appearance-none border-0 bg-transparent py-2.5 ps-4 pe-2 text-sm font-normal text-sa-primary shadow-none outline-none ring-0 placeholder:text-sa-muted focus:outline-none focus:ring-0 focus-visible:outline-none sm:text-[12.5px] ${className ?? ""}`}
          {...props}
        />
        <button
          type="button"
          className="me-3 flex size-[18px] shrink-0 cursor-pointer items-center justify-center text-sa-muted"
          aria-label={visible ? t("auth.hidePassword") : t("auth.showPassword")}
          onClick={() => setVisible((v) => !v)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/auth/eye-outline.svg" alt="" width={18} height={18} className="block size-[18px]" />
        </button>
      </div>
      {error ? (
        <p id={`${messageId}-error`} role="alert" className="text-[11px] leading-normal text-[var(--sa-action-danger)]">
          {error}
        </p>
      ) : null}
    </div>
  );
});

/** Google / Apple buttons: each only when that sign-in is on for this website's
 *  market on the integrations switchboard (ADR-005 phase G). */
export function AuthSocialButtons() {
  const t = useShopCopy();
  const { google, apple } = useSiteIntegrations().signIn;
  if (!google && !apple) return null;
  return (
    <div className="flex w-full flex-col gap-2">
      {google ? (
      <button
        type="button"
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-sa-border bg-surface py-2.5 text-[13px] font-normal text-sa-primary transition-colors hover:bg-section-soft"
        onClick={() => toast(t("auth.googleSoon"), "info")}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/auth/google.svg" alt="" width={16} height={16} className="size-[16px] shrink-0" />
        {t("auth.google")}
      </button>
      ) : null}
      {apple ? (
      <button
        type="button"
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-sa-border bg-surface py-2.5 text-[13px] font-normal text-sa-primary transition-colors hover:bg-section-soft"
        onClick={() => toast(t("auth.appleSoon"), "info")}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/auth/apple.svg" alt="" width={16} height={16} className="size-[16px] shrink-0" />
        {t("auth.apple")}
      </button>
      ) : null}
    </div>
  );
}

export function AuthDivider({ label }: { label?: string }) {
  const t = useShopCopy();
  return (
    <div className="flex w-full items-center gap-3 py-4">
      <span className="h-px flex-1 bg-sa-border" aria-hidden="true" />
      <span className="text-[11px] font-normal uppercase tracking-[0.08em] text-sa-muted">{label ?? t("auth.or")}</span>
      <span className="h-px flex-1 bg-sa-border" aria-hidden="true" />
    </div>
  );
}

export function AuthSubmitButton({
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="submit"
      className="flex w-full cursor-pointer items-center justify-center rounded-full bg-terra py-3.5 text-[13.5px] font-medium text-white transition-colors hover:bg-[var(--sa-action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
      {...props}
    >
      {children}
    </button>
  );
}
