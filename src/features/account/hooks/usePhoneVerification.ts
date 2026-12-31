"use client";

import { useState } from "react";
import { confirmPhoneVerification, requestPhoneVerification } from "@/features/auth/api/auth.service";
import type { PhoneCodeChannel } from "@/features/auth/types/auth";
import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";

type VerifyState = {
  phoneId: string;
  phoneE164: string;
  code: string;
  busy: boolean;
  error: string | null;
};

/**
 * A number is yours (sign-in, reset, staff benefits) only after you enter the
 * code we send to it. The code is checked for your account only.
 */
export function usePhoneVerification(onVerified: () => void) {
  const [state, setState] = useState<VerifyState | null>(null);

  async function send(phone: { id: string; phoneE164: string }, channel?: PhoneCodeChannel) {
    setState({ phoneId: phone.id, phoneE164: phone.phoneE164, code: "", busy: true, error: null });
    try {
      await requestPhoneVerification(phone.phoneE164, channel);
      setState((current) => (current ? { ...current, busy: false } : current));
    } catch (error) {
      setState((current) =>
        current ? { ...current, busy: false, error: getUserFacingErrorMessage(error) } : current,
      );
    }
  }

  async function confirm() {
    if (!state || !/^\d{6}$/.test(state.code)) return;
    setState({ ...state, busy: true, error: null });
    try {
      await confirmPhoneVerification(state.phoneE164, state.code);
      setState(null);
      onVerified();
    } catch (error) {
      setState({ ...state, busy: false, error: getUserFacingErrorMessage(error) });
    }
  }

  return {
    state,
    send,
    confirm,
    setCode: (code: string) => setState((current) => (current ? { ...current, code } : current)),
    cancel: () => setState(null),
  };
}
