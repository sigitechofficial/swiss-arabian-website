"use client";

import { usePathname } from "next/navigation";
import { useAuthBootstrapped, useIsAuthenticated } from "@/hooks/useCurrentUser";
import { signInHref } from "@/features/auth/utils/signInHref";

/**
 * The checkout's "Have an account? Sign in" offer, one rule for both brands (D97): shown to a guest
 * once the session is known (never flashed to a signed-in shopper), and the sign-in comes back to
 * checkout. Sapil's focused checkout had no way to sign in at all.
 */
export function useCheckoutSignIn(): { show: boolean; href: string } {
  const bootstrapped = useAuthBootstrapped();
  const signedIn = useIsAuthenticated();
  const pathname = usePathname();
  const here = typeof window === "undefined" ? pathname : `${window.location.pathname}${window.location.search}`;
  return { show: bootstrapped && !signedIn, href: signInHref(here) };
}
