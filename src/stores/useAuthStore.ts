"use client";

import { create } from "zustand";

export type StoreUser = {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  phoneE164?: string;
  zoneId?: string;
  isEmailVerified?: boolean;
  /** YYYY-MM-DD; null when none is on file, undefined when the server did not say. */
  dateOfBirth?: string | null;
};

type AuthState = {
  user: StoreUser | null;
  isAuthenticated: boolean;
  bootstrapped: boolean;
  /**
   * U164 (2026-12-01): when the shopper last signed out on purpose (ms). The signed-in page they
   * signed out from does not send them to sign in (the sign-out takes them home); a page opened
   * later, or a session that expired, still does. Cleared on sign-in.
   */
  signedOutAt: number | null;
  setUser: (user: StoreUser | null) => void;
  setBootstrapped: (value: boolean) => void;
  reset: (options?: { signedOut?: boolean }) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  bootstrapped: false,
  signedOutAt: null,
  setUser: (user) =>
    set({
      user,
      isAuthenticated: Boolean(user),
      ...(user ? { signedOutAt: null } : {}),
    }),
  setBootstrapped: (bootstrapped) => set({ bootstrapped }),
  reset: (options) =>
    set({
      user: null,
      isAuthenticated: false,
      bootstrapped: true,
      signedOutAt: options?.signedOut ? Date.now() : null,
    }),
}));
