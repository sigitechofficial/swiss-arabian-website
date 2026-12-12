"use client";

import type { ReactNode } from "react";
import { useAuthStore } from "@/stores/useAuthStore";

/** "signed-in" / "signed-out" once the session is restored or refused; null before (first paint). */
export type SessionView = "signed-in" | "signed-out" | null;

export function useSessionView(): SessionView {
  return useAuthStore((s) => (s.bootstrapped ? (s.isAuthenticated ? "signed-in" : "signed-out") : null));
}

/**
 * Shows the signed-in or the signed-out version of something in the header (the account link) from
 * the first paint, with no "Sign in" flash for a signed-in shopper (src/lib/auth/sessionHint.ts).
 *
 * Until the session is known (`view` null: the server's HTML and the first client render) both are
 * drawn and CSS shows the one the head script's `<html data-session>` mark picks; the other is
 * display:none, so it is out of the accessibility tree and the tab order. Server and client render
 * the same markup, so nothing mismatches. Once known, only the matching one is drawn.
 */
export function SessionSwitch({
  view,
  signedIn,
  signedOut,
}: {
  view: SessionView;
  signedIn: ReactNode;
  signedOut: ReactNode;
}) {
  if (view === "signed-in") return <>{signedIn}</>;
  if (view === "signed-out") return <>{signedOut}</>;
  return (
    <>
      <span className="contents signed-in:hidden" data-session-view="signed-out">
        {signedOut}
      </span>
      <span className="hidden signed-in:contents" data-session-view="signed-in">
        {signedIn}
      </span>
    </>
  );
}
