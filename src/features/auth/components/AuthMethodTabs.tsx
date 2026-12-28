"use client";

import { useRef, type KeyboardEvent } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { AUTH_METHODS, type AuthMethod } from "../schemas/auth.schema";

/** How a brand draws the switch; the behaviour (radio group, arrow keys) is the same for all. */
export type AuthMethodTabsLook = {
  group: string;
  option: string;
  selected: string;
  unselected: string;
};

/** Swiss Arabian: a soft track with a white chip on the chosen option. */
const SWISS_ARABIAN_LOOK: AuthMethodTabsLook = {
  group: "grid w-full grid-cols-2 gap-1 rounded-[10px] bg-black/[0.05] p-[3px]",
  option:
    "h-8 cursor-pointer rounded-[8px] text-label transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-terra disabled:cursor-default disabled:opacity-60",
  selected: "bg-surface font-medium text-sa-primary shadow-[0_1px_2px_rgba(36,31,27,0.12)]",
  unselected: "font-normal text-sa-secondary hover:text-sa-primary",
};

/**
 * Email / Phone switch above the sign-in and sign-up fields (a segmented control). It is a
 * radio group: one choice, arrow keys move between the two, the chosen one is announced.
 * `useLoginFlow` / `useRegisterForm` hold the choice. Swiss Arabian's look and words by
 * default; a brand passes its own `look` and `labels` (Sapil).
 */
export function AuthMethodTabs({
  value,
  onChange,
  methods = AUTH_METHODS,
  disabled,
  look = SWISS_ARABIAN_LOOK,
  labels,
}: {
  value: AuthMethod;
  onChange: (method: AuthMethod) => void;
  /** The contacts the store has on; with one of them there is nothing to choose and no switch. */
  methods?: readonly AuthMethod[];
  disabled?: boolean;
  look?: AuthMethodTabsLook;
  /** The two options and the group's name, in the page's language. */
  labels?: { email: string; phone: string; group: string };
}) {
  const t = useShopCopy();
  const refs = useRef<Record<AuthMethod, HTMLButtonElement | null>>({ email: null, phone: null });
  const words = labels ?? {
    email: t("account.email"),
    phone: t("checkout.form.phone"),
    group: t("auth.emailOrPhone"),
  };

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const index = AUTH_METHODS.indexOf(value);
    const forward = event.key === "ArrowRight" || event.key === "ArrowDown";
    const next =
      event.key === "Home"
        ? AUTH_METHODS[0]
        : event.key === "End"
          ? AUTH_METHODS[AUTH_METHODS.length - 1]
          : AUTH_METHODS[(index + (forward ? 1 : AUTH_METHODS.length - 1)) % AUTH_METHODS.length];
    onChange(next);
    refs.current[next]?.focus();
  }

  if (methods.length < 2) return null;
  return (
    <div role="radiogroup" aria-label={words.group} onKeyDown={onKeyDown} className={look.group}>
      {AUTH_METHODS.map((method) => {
        const selected = method === value;
        return (
          <button
            key={method}
            ref={(node) => {
              refs.current[method] = node;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(method)}
            className={`${look.option} ${selected ? look.selected : look.unselected}`}
          >
            {words[method]}
          </button>
        );
      })}
    </div>
  );
}
