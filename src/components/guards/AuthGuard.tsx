"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useLocaleRouter } from "@/lib/i18n/useLocaleRouter";
import { PageLoading } from "@/components/ui";
import { signInHref } from "@/features/auth/utils/signInHref";
import { useAuthStore } from "@/stores/useAuthStore";
import { hasStoredSession } from "@/lib/auth/token";

/** The stored session is read once per render; nothing announces a change to it here. */
function noSubscription(): () => void {
  return () => {};
}

export function AuthGuard({
  children,
  requireAuth = false,
  checking,
  redirecting,
}: {
  children: ReactNode;
  requireAuth?: boolean;
  /** Shown while the session is checked: pass the brand's `PageLoading` (from `@brand-ui`). */
  checking?: ReactNode;
  /** Shown while a signed-out shopper is sent to sign in. */
  redirecting?: ReactNode;
}) {
  const router = useLocaleRouter();
  const pathname = usePathname();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const bootstrapped = useAuthStore((s) => s.bootstrapped);
  const signedOutAt = useAuthStore((s) => s.signedOutAt);
  // The moment this page opened: a sign-out after it happened here.
  const [openedAt] = useState(() => Date.now());
  const signedOutHere = signedOutAt !== null && signedOutAt >= openedAt;
  // A browser with a stored session draws the page at once while the session is checked (UAE-G913:
  // every account page sat on a full-page "Checking session" for 1-3 s). Its data waits for the check
  // (shopper calls wait for the session, UAE-G911); a refused session still goes to sign in.
  // The server cannot see the session cookie: hydration uses its answer (false), then the browser's.
  const storedSession = useSyncExternalStore(noSubscription, hasStoredSession, () => false);

  useEffect(() => {
    if (!bootstrapped || !requireAuth) return;
    // A shopper who chose to sign out is on their way home: not to the sign-in page (U164).
    if (!isAuthenticated && !signedOutHere) {
      // Back to exactly where they were going: the page, its query and the
      // section (e.g. /account/profile#communication-preferences from an email).
      const here = pathname ? `${pathname}${window.location.search}${window.location.hash}` : "";
      router.replace(signInHref(here));
    }
  }, [bootstrapped, isAuthenticated, signedOutHere, requireAuth, router, pathname]);

  if (!bootstrapped) {
    if (storedSession) return children;
    return checking ?? <PageLoading label="Checking session…" labelKey="session" fill />;
  }

  if (requireAuth && !isAuthenticated) {
    return redirecting ?? <PageLoading label="Redirecting…" labelKey="redirecting" fill />;
  }

  return children;
}
