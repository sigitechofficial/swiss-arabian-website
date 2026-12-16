"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";

/**
 * The eye button beside a password field (UAE-G923). A toggle button: its name stays "Show
 * password" and `aria-pressed` says whether the password is showing, so a screen reader announces
 * the state; it controls its field (`aria-controls`). It sits outside the field's label, so the
 * field is named by its label alone ("Current password", not "Current password Show password").
 * A 44px tap area whatever the icon size.
 *
 * Where it sits is the component's job, not the caller's (UAE-QA 12 Dec BUG-004): "inline" is a
 * flex item beside the input; "overlay" lies inside the input's box at its end edge, over the
 * input's end padding. A caller never passes a position class, because two position utilities on
 * one element are decided by stylesheet order, not by which one the caller meant.
 */
export function PasswordRevealButton({
  shown,
  onToggle,
  controls,
  placement = "inline",
  className = "",
}: {
  shown: boolean;
  onToggle: () => void;
  /** The password input's id. */
  controls: string;
  /** inline: beside the input in a flex row. overlay: inside a `relative` wrapper, at the input's end. */
  placement?: "inline" | "overlay";
  /** Size and spacing only; never a position class. */
  className?: string;
}) {
  const t = useShopCopy();
  const position = placement === "overlay" ? "absolute inset-y-0 end-0 w-11" : "relative";
  return (
    <button
      type="button"
      aria-label={t("auth.showPassword")}
      aria-pressed={shown}
      aria-controls={controls}
      onClick={onToggle}
      className={`${position} grid shrink-0 cursor-pointer place-items-center border-0 bg-transparent p-0 text-sa-muted after:absolute after:-inset-3 after:content-[''] hover:text-terra ${className}`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
        <circle cx="12" cy="12" r="3" />
        {shown ? <path d="M4 20 20 4" /> : null}
      </svg>
    </button>
  );
}
