"use client";

import { useEffect, useRef } from "react";
import { useAuthBootstrapped, useIsAuthenticated } from "@/hooks/useCurrentUser";
import { useWishlistMutations } from "@/features/wishlist/hooks/useWishlistMutations";
import { takeSignInIntent } from "../utils/signInIntent";

/**
 * Finishes what the shopper asked for before signing in (D96), once, as soon as they are signed in:
 * the product they tapped the heart on is saved (the wishlist's own "Saved" note confirms it).
 * Mounted once for every brand, inside the session and query providers.
 */
export function SignInIntentRunner() {
  const bootstrapped = useAuthBootstrapped();
  const signedIn = useIsAuthenticated();
  const { add } = useWishlistMutations();
  const ran = useRef(false);
  useEffect(() => {
    if (!bootstrapped || !signedIn || ran.current) return;
    ran.current = true;
    const intent = takeSignInIntent();
    if (intent?.kind === "wishlistAdd") add.mutate(intent.productId);
  }, [add, bootstrapped, signedIn]);
  return null;
}
