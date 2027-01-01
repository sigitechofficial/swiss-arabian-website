"use client";

import { useCallback, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { findPickupPoints } from "../api/checkout.service";

type Place = { latitude: number; longitude: number };
export type LocateState = "idle" | "locating" | "denied" | "unavailable";

/** Typing settles this long before the list is asked again. */
const TYPING_MS = 300;

/** The points to choose from: by words, by the shopper's place, else those of the address city. */
export function usePickupPoints({
  sessionId,
  deliveryMethodId,
  countryCode,
  city,
  enabled,
}: {
  sessionId: string | null;
  deliveryMethodId: string;
  /** Another country has other points. */
  countryCode: string | null;
  city: string;
  enabled: boolean;
}) {
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState<Place | null>(null);
  const [locate, setLocate] = useState<LocateState>("idle");
  const [asked, setAsked] = useState({ query: "", city: city.trim() });

  useEffect(() => {
    const timer = window.setTimeout(() => setAsked({ query: query.trim(), city: city.trim() }), TYPING_MS);
    return () => window.clearTimeout(timer);
  }, [query, city]);

  const found = useQuery({
    queryKey: ["checkout-pickup-points", sessionId, deliveryMethodId, countryCode, asked.query, asked.city, place],
    queryFn: () =>
      findPickupPoints(sessionId!, {
        deliveryMethodId,
        ...(asked.query ? { query: asked.query } : {}),
        ...(asked.city ? { city: asked.city } : {}),
        ...(place ?? {}),
      }),
    enabled: enabled && Boolean(sessionId),
    staleTime: 60_000,
    // The list stays while the next one loads, so it does not jump at every letter.
    placeholderData: (previous) => previous,
  });

  const useMyPlace = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocate("unavailable");
      return;
    }
    setLocate("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPlace({ latitude: coords.latitude, longitude: coords.longitude });
        setQuery("");
        setLocate("idle");
      },
      () => setLocate("denied"),
      { timeout: 10_000, maximumAge: 300_000 },
    );
  }, []);

  return {
    query,
    setQuery,
    locate,
    useMyPlace,
    points: found.data?.points ?? [],
    total: found.data?.total ?? 0,
    loading: found.isPending,
    failed: found.isError,
    retry: () => void found.refetch(),
  };
}
