"use client";

import { useRef } from "react";
import { saveCheckoutContact } from "../api/checkout.service";

type Contact = { email: string; phone: string };

/** An address with an ending, a number with at least seven digits; the server decides what is valid. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const digitsOf = (value: string) => value.replace(/\D/g, "").length;

/** What to say about one field: complete, taken out again (up to four digits are the country's code alone), or nothing yet. */
function said(value: string, complete: boolean, empty: boolean, before: string): string | null {
  if (complete && value !== before) return value;
  return empty && before ? "" : null;
}

/**
 * A guest's email and phone, kept with their open checkout before "Place order" (UAE-G1440), so that a checkout they
 * leave is counted as one. Returns what the checkout form calls when the shopper leaves a field: never while they type,
 * once per value, and only where the market keeps it (`keepsContact`). The shopper sees nothing of it: a failed call
 * says nothing and holds nothing up, and the order takes the contact "Place order" sends.
 */
export function useEarlyContact(input: {
  checkoutSessionId: string | null | undefined;
  keepsContact: boolean | undefined;
  email: string;
  phone: string;
  /** The country of the delivery address: a national number is read in it. */
  countryCode: string;
}): () => void {
  const sent = useRef<{ session: string } & Contact>({ session: "", email: "", phone: "" });
  // One after the other: an earlier value never arrives after a later one.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  return () => {
    const { checkoutSessionId: session, keepsContact, countryCode } = input;
    if (!session || !keepsContact) return;
    if (sent.current.session !== session) sent.current = { session, email: "", phone: "" };
    const before = sent.current;
    const typedEmail = input.email.trim();
    const typedPhone = input.phone.trim();
    const email = said(typedEmail, EMAIL.test(typedEmail), typedEmail === "", before.email);
    const phone = said(typedPhone, digitsOf(typedPhone) >= 7, digitsOf(typedPhone) <= 4, before.phone);
    if (email === null && phone === null) return;
    sent.current = { session, email: email ?? before.email, phone: phone ?? before.phone };
    const change = {
      ...(email === null ? {} : { email }),
      ...(phone === null ? {} : { phone, ...(countryCode ? { countryCode } : {}) }),
    };
    queue.current = queue.current.then(() => saveCheckoutContact(session, change)).catch(() => undefined);
  };
}
