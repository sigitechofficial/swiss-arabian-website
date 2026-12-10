"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";

/**
 * The eye button beside a password field (UAE-G923). A toggle button: its name stays "Show
 * password" and `aria-pressed` says whether the password is showing, so a screen reader announces
 * the state; it controls its field (`aria-controls`). It sits outside the field's label, so the
 * field is named by its label alone ("Current password", not "Current password Show password").
 * A 44px tap area whatever the icon size.
 */
export function PasswordRevealButton({
  shown,
  onToggle,
  controls,
  className = "",
}: {
  shown: boolean;
  onToggle: () => void;
  /** The password input's id. */
  controls: string;
  className?: string;
}) {
  const t = useShopCopy();
  return (
    <button
      type="button"
      aria-label={t("auth.showPassword")}
      aria-pressed={shown}
      aria-controls={controls}
      onClick={onToggle}
      className={`relative grid shrink-0 cursor-pointer place-items-center border-0 bg-transparent p-0 text-sa-muted after:absolute after:-inset-3 after:content-[''] hover:text-terra ${className}`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
        <circle cx="12" cy="12" r="3" />
        {shown ? <path d="M4 20 20 4" /> : null}
      </svg>
    </button>
  );
}
