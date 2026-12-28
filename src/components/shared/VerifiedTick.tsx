"use client";

import { useEffect, useRef, useState } from "react";
import { rvVerifiedButton, rvVerifiedDot, rvVerifiedTip, rvVerifiedTipOpen } from "@/styles/pdpReviewsChrome";

/** The green circle with a drawn tick: the "✓" character came out lopsided in it. */
export function VerifiedMark() {
  return (
    <span className={rvVerifiedDot} aria-hidden="true">
      <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.2 5.3l1.9 1.9 3.8-4.2" />
      </svg>
    </span>
  );
}

/**
 * A verified buyer: a green tick after the name (owner, 2026-12-28; the words stood there before). The
 * words show on hover, on keyboard focus and on a press, and are the button's name for a screen reader.
 */
export function VerifiedTick({ label }: { label: string }) {
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!button.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <button ref={button} type="button" className={rvVerifiedButton} aria-label={label} onClick={() => setOpen((was) => !was)}>
      <VerifiedMark />
      <span className={`${rvVerifiedTip} ${open ? rvVerifiedTipOpen : ""}`} aria-hidden="true">
        {label}
      </span>
    </button>
  );
}
