"use client";

import { useEffect, useRef, useState } from "react";
import { rvVerifiedButton, rvVerifiedDot, rvVerifiedTip, rvVerifiedTipOpen } from "@/styles/pdpReviewsChrome";

/**
 * The verified badge (owner, 2027-01-01: "like verified profiles on Instagram or Facebook"): a blue
 * scalloped rosette with a white tick, drawn, so it is crisp at any size.
 */
export function VerifiedMark() {
  return (
    <span className={rvVerifiedDot} aria-hidden="true">
      <svg viewBox="0 0 24 24" className="size-full">
        <path d="M10.78 1.86Q12.00 0.80 13.22 1.86Q14.43 2.92 16.02 2.61Q17.60 2.30 18.12 3.83Q18.65 5.35 20.17 5.88Q21.70 6.40 21.39 7.98Q21.08 9.57 22.14 10.78Q23.20 12.00 22.14 13.22Q21.08 14.43 21.39 16.02Q21.70 17.60 20.17 18.12Q18.65 18.65 18.12 20.17Q17.60 21.70 16.02 21.39Q14.43 21.08 13.22 22.14Q12.00 23.20 10.78 22.14Q9.57 21.08 7.98 21.39Q6.40 21.70 5.88 20.17Q5.35 18.65 3.83 18.12Q2.30 17.60 2.61 16.02Q2.92 14.43 1.86 13.22Q0.80 12.00 1.86 10.78Q2.92 9.57 2.61 7.98Q2.30 6.40 3.83 5.88Q5.35 5.35 5.88 3.83Q6.40 2.30 7.98 2.61Q9.57 2.92 10.78 1.86Z" fill="currentColor" />
        <path d="M7.6 12.3l3 3 5.8-6.4" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/**
 * A verified buyer: the verified badge after the name (owner, 2026-12-28; the words stood there before). The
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
