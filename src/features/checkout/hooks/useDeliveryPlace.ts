"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import type { CheckoutAddressSnapshot, CheckoutSessionResponse } from "../types/checkout";
import type { AddressFields, AddressParts } from "../utils/addressSnapshot";
import { placeKey, placeSnapshot } from "../utils/paymentRules";
import type { useCheckout } from "./useCheckout";

/** After the last key press in the city field. */
export const PLACE_PAUSE_MS = 700;

/**
 * Only for a market whose rules hide payment methods by region or city: the server is told where the
 * order goes once the shopper pauses, so the payment methods are right before Place order. Once per
 * place; no request at all in every other market.
 */
export function useDeliveryPlace({
  session,
  ready,
  shipping,
  parts,
  countryCode,
  sendPlace,
}: {
  session: CheckoutSessionResponse | null;
  ready: boolean;
  shipping: AddressFields;
  parts: AddressParts;
  countryCode: string;
  sendPlace: ReturnType<typeof useCheckout>["sendPlace"];
}) {
  const sessionId = session?.checkoutSessionId;
  const asked = ready && session?.paymentRules?.dependsOnPlace === true;
  const key = placeKey(placeSnapshot(shipping, { countryCode, parts }));
  const toldRef = useRef<{ sessionId: string; key: string } | null>(null);
  const send = useEffectEvent(async (id: string) => {
    const saved = session?.savedAddress;
    // What the server knows: what was sent last, else the address it kept for this bag, else nothing.
    const known: string =
      toldRef.current?.sessionId === id
        ? toldRef.current.key
        : placeKey((saved?.shipping ?? { countryCode }) as Partial<CheckoutAddressSnapshot>);
    if (known === key) return;
    const before = toldRef.current;
    toldRef.current = { sessionId: id, key };
    const arrived = await sendPlace(placeSnapshot(shipping, { countryCode, parts, saved }));
    if (!arrived && toldRef.current?.key === key) toldRef.current = before;
  });
  useEffect(() => {
    if (!asked || !sessionId) return;
    const timer = window.setTimeout(() => void send(sessionId), PLACE_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [asked, sessionId, key]);
}
