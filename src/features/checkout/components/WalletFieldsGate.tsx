"use client";

import { useEffect, useState, type ReactNode } from "react";
import { CHECKOUT_FORM_ID, useWalletFieldsCheck } from "../context/WalletOrderPlacement";

/**
 * Apple Pay / Google Pay only once the checkout's fields are complete (owner, 2026-12-21).
 *
 * Stripe's Checkout Sessions wallet button cannot be stopped once tapped (its element has no
 * click handler), and the shopper confirmed in the wallet (Face ID) before the checkout found an
 * empty Nationality and the sheet said "Payment failed". So while a required field is empty the
 * button is covered: a tap marks what is missing and focuses the first field, and `label` says
 * why under the button. Once everything is filled (checked as the shopper types, marking
 * nothing), the cover is gone and the wallet button works as before. Without a checker (a page
 * that gives none), nothing is covered.
 */
export function WalletFieldsGate({ label, children }: { label: string; children: ReactNode }) {
  const gate = useWalletFieldsCheck();
  // Re-read after the shopper types: the form's own validity is current once the input event
  // has run (controlled fields, browser autofill and native selects alike).
  const [, setTick] = useState(0);
  useEffect(() => {
    const form = document.getElementById(CHECKOUT_FORM_ID);
    if (!form) return;
    let timer: number | undefined;
    const update = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setTick((tick) => tick + 1), 60);
    };
    form.addEventListener("input", update);
    form.addEventListener("change", update);
    return () => {
      window.clearTimeout(timer);
      form.removeEventListener("input", update);
      form.removeEventListener("change", update);
    };
  }, []);
  const complete = gate ? gate.isComplete() : true;

  return (
    <div className="relative" data-wallet-gate={complete ? "open" : "fields"}>
      {children}
      {complete ? null : (
        <>
          <button
            type="button"
            className="absolute inset-0 z-[1] m-0 cursor-pointer border-0 bg-transparent p-0"
            aria-label={label}
            onClick={() => gate?.check()}
          />
          <p className="mt-2 mb-0 text-label leading-snug text-[var(--brand-accent)]" role="status">
            {label}
          </p>
        </>
      )}
    </div>
  );
}
