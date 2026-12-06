"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { apiPost } from "@/lib/api/apiClient";

export type NewsletterLinkKind = "confirm" | "unsubscribe";
/** `failed`: the link is not valid; `error`: the site could not be reached (try again). */
export type NewsletterLinkStatus =
  "idle" | "working" | "done" | "expired" | "failed" | "error";

/**
 * The two links of the newsletter confirmation email (UAE-G356), for every brand:
 * `/newsletter/confirm?token=` and `/newsletter/unsubscribe?token=`. The shopper acts with a
 * button, never on page load, so mail scanners that open links cannot confirm a sign-up
 * (the point of double opt-in) or unsubscribe anyone. No sign-in is needed: the token is the
 * credential.
 */
export function useNewsletterLink(kind: NewsletterLinkKind) {
  const token = useSearchParams().get("token") ?? "";
  const [status, setStatus] = useState<NewsletterLinkStatus>(
    token ? "idle" : "failed",
  );
  const act = async () => {
    setStatus("working");
    try {
      const result = await apiPost<{ ok: boolean; reason?: string }>(
        `/storefront/newsletter/${kind}`,
        { token },
        { skipAuth: true },
      );
      setStatus(
        result.ok ? "done" : result.reason === "EXPIRED" ? "expired" : "failed",
      );
    } catch {
      setStatus("error");
    }
  };
  return { status, act };
}
