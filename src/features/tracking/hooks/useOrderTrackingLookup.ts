"use client";

import { useEffect, useState, type FormEvent } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useLocaleRouter } from "@/lib/i18n/useLocaleRouter";
import { useQuery } from "@tanstack/react-query";
import { useHydrated } from "@/hooks/useHydrated";
import { useAuthStore } from "@/stores/useAuthStore";
import {
  getOrderTracking,
  getOrderTrackingTimeline,
  type TrackingProof,
} from "../api/orderTracking.service";
import { readTrackingProof, storeTrackingProof } from "../utils/trackingProof";

export type TrackLookupError = "orderNumber" | "contact";

/**
 * `/track`: find an order by its number and the email address or phone number given at checkout
 * (UAE-G716), what a shopper actually knows. A signed-in shopper needs only the number for their
 * own orders. The contact goes to the order page through this tab's storage, never the address.
 */
export function useTrackLookup() {
  const router = useLocaleRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [orderNumber, setOrderNumber] = useState("");
  const [contact, setContact] = useState("");
  const [error, setError] = useState<TrackLookupError | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const number = orderNumber.trim().replace(/^#/, "").toUpperCase();
    if (!number) return setError("orderNumber");
    if (!isAuthenticated && !contact.trim()) return setError("contact");
    setError(null);
    if (contact.trim()) storeTrackingProof(number, { contact: contact.trim() });
    router.push(`/track/${encodeURIComponent(number)}`);
  }

  return { isAuthenticated, orderNumber, setOrderNumber, contact, setContact, error, submit };
}

export type GuestContactError = "empty";

/** The proof an email link brought in the address (`?link=`; older emails `?token=`). */
function proofFromAddress(
  link: string | null,
  token: string | null,
  orderNumber: string,
): TrackingProof | null {
  if (link) return { link };
  if (token && token !== orderNumber) return { orderAccessToken: token };
  return null;
}

/**
 * `/track/[orderNumber]`: the order's tracking summary for the signed-in owner, or for a guest
 * proving the order with the link from the order email, the email or phone given at checkout,
 * or the access token the checkout kept on this device. Also loads the carrier timeline once
 * there is a shipment.
 */
export function useGuestTracking(orderNumber: string) {
  const router = useLocaleRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const hydrated = useHydrated();
  const bootstrapped = useAuthStore((s) => s.bootstrapped);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  // Keep the email link's proof for this order and take it out of the address bar, so it is not
  // shared or logged.
  const urlLink = searchParams.get("link");
  const urlToken = searchParams.get("token") ?? searchParams.get("orderAccessToken");
  const urlProof = proofFromAddress(urlLink, urlToken, orderNumber);
  useEffect(() => {
    const fromAddress = proofFromAddress(urlLink, urlToken, orderNumber);
    if (!fromAddress) return;
    storeTrackingProof(orderNumber, fromAddress);
    router.replace(pathname);
  }, [urlLink, urlToken, orderNumber, pathname, router]);

  const storedProof = hydrated ? readTrackingProof(orderNumber) : null;
  const [enteredProof, setEnteredProof] = useState<TrackingProof | null>(null);
  const [contactInput, setContactInput] = useState("");
  const [formError, setFormError] = useState<GuestContactError | null>(null);
  const proof = enteredProof ?? urlProof ?? storedProof;
  const proofKey = proof ? JSON.stringify(proof) : "none";

  const accountQuery = useQuery({
    queryKey: ["order-tracking", orderNumber, "account"],
    queryFn: () => getOrderTracking(orderNumber),
    enabled: bootstrapped && isAuthenticated,
    retry: false,
  });

  // Guests, or signed-in shoppers tracking an order that is not in their account.
  const guestEnabled = bootstrapped && Boolean(proof) && (!isAuthenticated || accountQuery.isError);
  const guestQuery = useQuery({
    queryKey: ["order-tracking", orderNumber, "guest", proofKey],
    queryFn: () => getOrderTracking(orderNumber, proof),
    enabled: guestEnabled,
    retry: false,
  });

  // Keep a typed contact only once it has worked (this tab only).
  useEffect(() => {
    if (guestQuery.data && enteredProof) storeTrackingProof(orderNumber, enteredProof);
  }, [guestQuery.data, enteredProof, orderNumber]);

  const summary = accountQuery.data ?? guestQuery.data ?? null;
  const viaGuestProof = !accountQuery.data && Boolean(guestQuery.data);
  const timelineQuery = useQuery({
    queryKey: ["order-tracking-timeline", orderNumber, viaGuestProof ? proofKey : "account"],
    queryFn: () => getOrderTrackingTimeline(orderNumber, viaGuestProof ? proof : null),
    enabled: Boolean(summary?.shipments.length),
    retry: false,
  });

  const loading =
    !hydrated ||
    !bootstrapped ||
    (isAuthenticated && accountQuery.isPending) ||
    (guestEnabled && guestQuery.isPending);

  function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = contactInput.trim();
    if (!value) return setFormError("empty");
    setFormError(null);
    setEnteredProof({ contact: value });
  }

  return {
    pathname,
    isAuthenticated,
    loading,
    summary,
    /** When the summary was read (the cancel countdown runs from it). */
    summaryUpdatedAt: accountQuery.data ? accountQuery.dataUpdatedAt : guestQuery.dataUpdatedAt,
    timeline: timelineQuery.data,
    /** The proof that opened the order for a guest (returns and exchanges use it too). */
    guestProof: viaGuestProof ? proof : null,
    /** The order is the signed-in shopper's own (link to the full order). */
    ownOrder: Boolean(accountQuery.data && summary && !summary.isGuestOrder),
    notInAccount: isAuthenticated && accountQuery.isError,
    /** The contact or link given did not open the order. */
    proofRejected: guestQuery.isError,
    hasProof: Boolean(proof),
    contactInput,
    setContactInput,
    formError,
    lookup,
  };
}
