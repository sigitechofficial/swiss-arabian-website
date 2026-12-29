"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiClientError } from "@/lib/api/apiError";
import { KeyedError } from "@/lib/i18n/keyedError";
import { useLocaleRouter } from "@/lib/i18n/useLocaleRouter";
import { signInWithProvider } from "../api/auth.service";
import { applyAuthResult } from "../lib/applyAuthSession";
import { newAccountMarket } from "../lib/newAccountMarket";
import { signInNonce, signInNonceIsOld, spendSignInNonce } from "../lib/signInNonce";
import { PROVIDER_NAME, type SocialAnswer, type SocialProvider } from "../lib/socialProviders";
import { isEmailVerificationRequired } from "../types/auth";
import { useAuthFeedback, useReturnTo, verifyEmailHref, type AuthFeedback } from "./useAuthForms";

const NONCE_CHECK_MS = 30_000;

/**
 * Refusals the server gives without a code of their own. Its general sentences do not fit a sign-in
 * ("Please sign in to continue"), so the shop says what happened.
 */
function refusal(error: unknown): unknown {
  if (!(error instanceof ApiClientError)) return error;
  // The provider's answer was not accepted (it took longer than ten minutes, for example).
  if (error.code === "UNAUTHORIZED") return new KeyedError("auth.social.failed");
  // The email belongs to an account our team must connect by hand.
  if (error.code === "BUSINESS_RULE_FAILED") return new KeyedError("auth.social.needsHelp");
  return error;
}

/** The nonce for the buttons, replaced before it is too old and after every use. */
function useSignInNonce(enabled: boolean) {
  const [state, setState] = useState<{ nonce: string | null; failed: boolean }>({ nonce: null, failed: false });
  const [turn, setTurn] = useState(0);
  const renew = useCallback(() => setTurn((value) => value + 1), []);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    signInNonce().then(
      (nonce) => live && setState({ nonce, failed: false }),
      () => live && setState({ nonce: null, failed: true }),
    );
    return () => {
      live = false;
    };
  }, [enabled, turn]);

  useEffect(() => {
    if (!enabled) return;
    // Only while the page is looked at: a tab left open asks for nothing until the customer is back.
    const check = () => {
      if (document.visibilityState === "visible" && signInNonceIsOld()) renew();
    };
    const timer = window.setInterval(check, NONCE_CHECK_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [enabled, renew]);

  return { ...state, renew };
}

/**
 * Sign in or sign up with Google / Apple, the same for every brand and for both pages: the server
 * signs in the customer it knows and creates an account for a new one. The guest bag, the page to
 * return to and what the shopper was doing are kept as with every other sign-in.
 */
export function useSocialSignIn(enabled: boolean, feedback?: AuthFeedback) {
  const router = useLocaleRouter();
  const say = useAuthFeedback(feedback);
  const returnTo = useReturnTo();
  const { nonce, failed: nonceFailed, renew } = useSignInNonce(enabled);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);

  async function onAnswer(provider: SocialProvider, answer: SocialAnswer) {
    if (running.current) return;
    if (answer.kind !== "token") {
      say.error(
        answer.kind === "blocked"
          ? new KeyedError("auth.social.popupBlocked", { provider: PROVIDER_NAME[provider] })
          : new KeyedError("auth.social.failed"),
      );
      return;
    }
    running.current = true;
    setBusy(true);
    spendSignInNonce();
    try {
      const result = await signInWithProvider(provider, { idToken: answer.idToken, ...newAccountMarket() });
      if (isEmailVerificationRequired(result)) {
        router.push(verifyEmailHref(result.email, returnTo));
        return;
      }
      applyAuthResult(result);
      say.notice("signedIn");
      router.push(returnTo);
    } catch (error) {
      say.error(refusal(error));
      running.current = false;
      setBusy(false);
      renew();
    }
  }

  return { nonce, nonceFailed, renewNonce: renew, busy, onAnswer };
}
