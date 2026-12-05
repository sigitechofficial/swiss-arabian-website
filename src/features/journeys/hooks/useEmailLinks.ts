"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { COMMUNICATION_PREFERENCES_ID } from "@/features/account/hooks/useCommunicationPreferences";
import { signInHref } from "@/features/auth/utils/signInHref";
import { apiPost } from "@/lib/api/apiClient";
import { localizeHref } from "@/lib/i18n/localePath";
import { useAuthStore } from "@/stores/useAuthStore";

type LinkOpenResult = { ok: boolean; destination: string | null };

/** Only ever forward to a path on this site: the backend checks too, this is the second lock. */
export function isSitePath(path: string | null): path is string {
  return Boolean(path && path.startsWith("/") && !path.startsWith("//") && !path.includes("\\"));
}

/**
 * A bag or checkout address. A journey email about a bag (cart or checkout reminder) is about the
 * customer's own bag, which is kept on their account: signed out, the site shows an empty guest bag
 * (live test G16), so the link signs them in first and then opens the bag.
 */
export function opensCustomerBag(destination: string): boolean {
  const path = destination.split(/[?#]/)[0] || "/";
  return path === "/cart" || path === "/checkout" || path.startsWith("/checkout/");
}

/** The account's communication preferences (sign-in first when needed). */
export const PREFERENCES_PATH = `/account/profile#${COMMUNICATION_PREFERENCES_ID}`;

export type UnsubscribeStatus = "idle" | "working" | "done" | "failed";

/**
 * The unsubscribe link at the bottom of every marketing email, for every brand.
 * The customer confirms with one click (a button, not the page load, so mail
 * scanners that prefetch links cannot unsubscribe anyone). The signed token in
 * the link identifies them; no sign-in is needed.
 */
export function useUnsubscribe() {
  const token = useSearchParams().get("token") ?? "";
  const [status, setStatus] = useState<UnsubscribeStatus>(token ? "idle" : "failed");
  const confirm = async () => {
    setStatus("working");
    try {
      const result = await apiPost<{ ok: boolean }>("/storefront/email-preferences/unsubscribe", { token });
      setStatus(result.ok ? "done" : "failed");
    } catch {
      setStatus("failed");
    }
  };
  return { status, confirm };
}

/**
 * A journey email's button (`/r?t=<token>`), for every brand: tells the backend
 * it was pressed (so the click can be reported), then forwards to the page the
 * email meant, in the reader's language. Never signs anyone in: for the bag or
 * checkout, a signed-out reader goes to sign-in first and lands on the bag after
 * (see opensCustomerBag). Runs in the browser, so mail scanners that only fetch
 * the address do not count as clicks.
 */
export function useEmailLinkRedirect() {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const token = useSearchParams().get("t") ?? "";
  const [failed, setFailed] = useState(!token);
  const [destination, setDestination] = useState<string | null>(null);
  const bootstrapped = useAuthStore((s) => s.bootstrapped);
  const signedIn = useAuthStore((s) => s.isAuthenticated);
  const started = useRef(false);
  const forwarded = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    apiPost<LinkOpenResult>("/storefront/email-links/open", { token })
      .then((result) => {
        if (result.ok && isSitePath(result.destination)) {
          setDestination(result.destination);
        } else {
          setFailed(true);
        }
      })
      .catch(() => setFailed(true));
  }, [token]);

  // Forward once the session is known: signed in or not decides where a bag link goes.
  useEffect(() => {
    if (!destination || !bootstrapped || forwarded.current) return;
    forwarded.current = true;
    const target = localizeHref(destination, pathname);
    router.replace(
      !signedIn && opensCustomerBag(destination) ? localizeHref(signInHref(target), pathname) : target,
    );
  }, [destination, bootstrapped, signedIn, router, pathname]);

  return { failed };
}
