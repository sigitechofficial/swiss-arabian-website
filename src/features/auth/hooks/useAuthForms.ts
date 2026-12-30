"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocaleRouter } from "@/lib/i18n/useLocaleRouter";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast, toastFailure } from "@/components/ui/Toaster";
import { toastApiError } from "@/lib/api/toastApiError";
import { refreshCustomerScopedCaches } from "@/lib/auth/sessionCache";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { isValidMobile } from "@/components/ui/phone/usePhoneNumberField";
import type { MessageKey } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  confirmEmailLoginCode,
  confirmEmailVerification,
  confirmPhoneLoginCode,
  confirmSignup,
  forgotPassword,
  loginCustomer,
  registerCustomer,
  requestEmailLoginCode,
  requestEmailVerification,
  requestPhoneLoginCode,
  resendOtp,
  resendSignupCode,
  resetPassword,
  toLoginIdentifier,
} from "../api/auth.service";
import { applyAuthResult } from "../lib/applyAuthSession";
import { newAccountMarket } from "../lib/newAccountMarket";
import { signInAccess } from "../lib/signInAccess";
import {
  forgotPasswordSchema,
  codeRequestSchema,
  loginSchema,
  type AuthMethod,
  type CodeRequestFormValues,
  registerSchemaFor,
  resetPasswordSchema,
  type ForgotPasswordFormValues,
  type LoginFormValues,
  type RegisterFormValues,
  type ResetPasswordFormValues,
  type SignupCodesFormValues,
} from "../schemas/auth.schema";
import {
  isAuthResult,
  isEmailVerificationRequired,
  isSignupCompleted,
  type PhoneCodeChannel,
  type SignupPending,
} from "../types/auth";
import { markNewAccount } from "../utils/newAccountGreeting";
import { clearSocialLinkToken, readSocialLinkToken } from "../utils/socialLinkToken";
import { clearResetIdentifier, readResetIdentifier, storeResetIdentifier } from "../utils/resetIdentifier";
import { authHrefKeepingReturn, safeReturnPath } from "../utils/safeReturnPath";
import { ApiClientError } from "@/lib/api/apiError";
import { formError } from "@/lib/i18n/formErrors";

/**
 * Auth form logic shared by every brand. Each hook reports what happened as a
 * notice code and API failures as errors; by default both become Swiss
 * Arabian's toasts, and a brand can pass its own handlers to show them inline.
 */
export type AuthNotice =
  | "codeSent"
  | "codeResent"
  | "signupCodesSent"
  | "accountFound"
  | "signedUp"
  | "signedIn"
  | "emailVerifiedSignedIn"
  | "signedInNotConnected"
  | "emailVerifiedSignIn"
  | "resetCodeSent"
  | "passwordUpdated"
  | "chooseCountry";

export type AuthFeedback = {
  onNotice?: (notice: AuthNotice) => void;
  onError?: (error: unknown) => void;
  /** The next try starts: what the page says about the last one goes. */
  onTry?: () => void;
  /** The brand says a wrong password in its own line, not under the password. */
  ownSignInLine?: boolean;
};

/** Swiss Arabian's toast for each notice (`auth.notice.<name>` in `src/messages`). */
const DEFAULT_NOTICES: Record<Exclude<AuthNotice, "chooseCountry">, MessageKey> = {
  codeSent: "auth.notice.codeSent",
  codeResent: "auth.notice.codeResent",
  signupCodesSent: "auth.notice.signupCodesSent",
  accountFound: "auth.notice.accountFound",
  signedUp: "auth.notice.signedUp",
  signedIn: "auth.notice.signedIn",
  emailVerifiedSignedIn: "auth.notice.emailVerifiedSignedIn",
  signedInNotConnected: "auth.notice.signedInNotConnected",
  emailVerifiedSignIn: "auth.notice.emailVerifiedSignIn",
  resetCodeSent: "auth.notice.resetCodeSent",
  passwordUpdated: "auth.notice.passwordUpdated",
};

export function useAuthFeedback(feedback: AuthFeedback = {}) {
  const copy = useShopCopy();
  return {
    notice: (notice: AuthNotice) => {
      if (feedback.onNotice) return feedback.onNotice(notice);
      if (notice === "chooseCountry") return toast(copy("chooseCountry"), "error");
      toast(copy(DEFAULT_NOTICES[notice]), "success");
    },
    error: (error: unknown) => (feedback.onError ? feedback.onError(error) : toastApiError(error)),
    tries: () => feedback.onTry?.(),
  };
}

/** The sign-up is over (30 minutes, or finished elsewhere): no code of it works any more, only a new one. */
function isSignupExpired(error: unknown): boolean {
  return error instanceof ApiClientError && error.code === "SIGN_UP_EXPIRED";
}

/** Another auth page's link (sign in, register, forgot password), keeping `?returnTo=`. */
export function useAuthHref(path: "/login" | "/register" | "/forgot-password"): string {
  const searchParams = useSearchParams();
  return authHrefKeepingReturn(path, searchParams.get("returnTo"));
}

/** `?returnTo=` when it is a path on this site, else the account page. */
export function useReturnTo(fallbackWhenMissing = "/account") {
  const searchParams = useSearchParams();
  return safeReturnPath(searchParams.get("returnTo"), fallbackWhenMissing);
}

/** The page that asks for the code sent to an email, still on the way to the shopper's page. */
export function verifyEmailHref(email: string, returnTo: string): string {
  return `/verify?${new URLSearchParams({ email, returnTo }).toString()}`;
}

/** The email or mobile and password don't match an account (the server never says which). */
function isWrongSignIn(error: unknown): boolean {
  return error instanceof ApiClientError && error.code === "SIGN_IN_INVALID_CREDENTIALS";
}

/** Seconds before "Resend code" becomes available again. */
export const RESEND_SECONDS = 30;

const codeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, formError("formError.code6Emailed")),
});
type CodeValues = z.infer<typeof codeSchema>;

/** `aisha@example.com` → `ai•••@example.com` — shown back, never the full address. */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${"•".repeat(Math.max(local.length - 2, 1))}@${domain}`;
}

/** `+971501234567` → `67`: the last digits only, for "your mobile ending in 67". */
export function phoneEnding(e164: string): string {
  return e164.replace(/\D/g, "").slice(-2);
}

/**
 * Sign-in steps. The code steps carry where the code went: an email, or a mobile in
 * E.164, as the Email / Phone tab said when it was requested.
 */
export type LoginStep =
  | { kind: "password" }
  | { kind: "code-request" }
  | { kind: "code-confirm"; method: AuthMethod; identifier: string };

/** The ways to sign in that this website shows (admin Settings → Customer accounts). */
function useSignInAccess() {
  const { signInWays, accountVerification } = useSiteIntegrations();
  return useMemo(() => signInAccess({ signInWays, accountVerification }), [signInWays, accountVerification]);
}

/**
 * Sign in: password, or a one-time code by email or mobile (request → enter code →
 * signed in), whichever the store has on. Unverified accounts go to /verify.
 */
export function useLoginFlow(feedback?: AuthFeedback) {
  const access = useSignInAccess();
  const router = useLocaleRouter();
  const say = useAuthFeedback(feedback);
  const copy = useShopCopy();
  const searchParams = useSearchParams();
  const returnTo = safeReturnPath(searchParams.get("returnTo"));
  const [step, setStep] = useState<LoginStep>(() => firstStep(access.methods[0]));
  const [resendSeconds, setResendSeconds] = useState(0);

  // Email / Phone tabs: one choice for the password form and the one-time code form.
  const [method, setMethodState] = useState<AuthMethod>(access.methods[0]);
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { method: access.methods[0], identifier: "", password: "", remember: false },
  });
  const codeRequestForm = useForm<CodeRequestFormValues>({
    resolver: zodResolver(codeRequestSchema),
    defaultValues: { method: access.methods[0], identifier: "" },
  });
  const codeForm = useForm<CodeValues>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: "" },
  });
  const codeValue = useWatch({ control: codeForm.control, name: "code" });

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const id = window.setTimeout(() => setResendSeconds((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(id);
  }, [resendSeconds]);

  /** The password form, or the code form where this contact has no password. */
  function firstStep(next: AuthMethod): LoginStep {
    return access.password(next) ? { kind: "password" } : { kind: "code-request" };
  }

  function finishLogin() {
    router.push(returnTo);
  }

  /**
   * Switch the tab. The other tab's value never carries over (an email is not a phone):
   * the field starts empty and its error goes.
   */
  function setMethod(next: AuthMethod) {
    if (next === method) return;
    say.tries();
    setMethodState(next);
    form.reset({ ...form.getValues(), method: next, identifier: "" });
    codeRequestForm.reset({ method: next, identifier: "" });
    // The code form stays only when the shopper chose it, and only where there are codes.
    const choseCode = step.kind === "code-request" && access.password(method);
    if (!choseCode || !access.code(next)) setStep(firstStep(next));
  }

  async function onSubmit(values: LoginFormValues) {
    say.tries();
    try {
      const result = await loginCustomer({
        // The phone tab already gives E.164; an email is sent as typed.
        identifier: values.method === "phone" ? values.identifier : toLoginIdentifier(values.identifier),
        password: values.password,
      });
      if (isEmailVerificationRequired(result)) {
        router.push(verifyEmailHref(result.email, returnTo));
        return;
      }
      if (isAuthResult(result)) {
        applyAuthResult(result);
        finishLogin();
      }
    } catch (error) {
      if (isWrongSignIn(error) && !feedback?.ownSignInLine) {
        // A line under the password that stays until the next try, with the pop-up (U115), not
        // only a pop-up that closes by itself (C75). A brand with its own message line (Sapil)
        // shows it there instead.
        form.setError("password", { type: "server", message: formError("formError.signInWrong") });
        toastFailure(copy("formError.signInWrong"), { inline: true });
        return;
      }
      say.error(error);
    }
  }

  /** The code form on the same tab, with whatever was already typed there. */
  function switchToCode() {
    say.tries();
    codeRequestForm.reset({ method, identifier: form.getValues("identifier").trim() });
    codeForm.reset({ code: "" });
    setStep({ kind: "code-request" });
  }

  /**
   * Back to the password form, on the tab the code was for, with that email or mobile. Where there
   * is no password: back to the code form, to use another one.
   */
  function switchToPassword(target?: { method: AuthMethod; identifier: string }) {
    say.tries();
    if (target) {
      setMethodState(target.method);
      form.reset({ ...form.getValues(), method: target.method, identifier: target.identifier });
    }
    codeForm.reset({ code: "" });
    setStep(firstStep(target?.method ?? method));
  }

  async function onRequestCode(values: CodeRequestFormValues) {
    const identifier = values.identifier.trim();
    say.tries();
    try {
      if (values.method === "email") await requestEmailLoginCode(identifier);
      else await requestPhoneLoginCode(identifier);
      codeForm.reset({ code: "" });
      setResendSeconds(RESEND_SECONDS);
      setStep({ kind: "code-confirm", method: values.method, identifier });
      // Deliberately vague — never reveal whether an account exists.
      say.notice("codeSent");
    } catch (error) {
      say.error(error);
    }
  }

  async function onConfirmCode(values: CodeValues) {
    if (step.kind !== "code-confirm") return;
    say.tries();
    try {
      const code = values.code.trim();
      const result =
        step.method === "email"
          ? await confirmEmailLoginCode({ email: step.identifier, code })
          : await confirmPhoneLoginCode({ phone: step.identifier, code });
      applyAuthResult(result);
      say.notice("signedIn");
      finishLogin();
    } catch (error) {
      say.error(error);
    }
  }

  async function onResend() {
    if (step.kind !== "code-confirm" || resendSeconds > 0) return;
    say.tries();
    try {
      if (step.method === "email") await resendOtp(step.identifier, "LOGIN");
      else await requestPhoneLoginCode(step.identifier);
      setResendSeconds(RESEND_SECONDS);
      say.notice("codeResent");
    } catch (error) {
      say.error(error);
    }
  }

  return {
    step,
    /** The selected Email / Phone tab. */
    method,
    setMethod,
    /** The Email / Phone tabs to show; with one contact there is nothing to choose. */
    methods: access.methods,
    /** With one contact: the other one, for customers who signed up with only that, and back again. */
    otherMethod: access.closedMethod && (method === access.closedMethod ? access.methods[0] : access.closedMethod),
    isClosedMethod: method === access.closedMethod,
    // The backend's settings (site integrations), not build flags.
    codeSignInEnabled: access.code(method),
    passwordSignInEnabled: access.password(method),
    form,
    codeRequestForm,
    codeForm,
    codeValue,
    setCode: (code: string) => codeForm.setValue("code", code, { shouldValidate: true, shouldDirty: true }),
    resendSeconds,
    submitPassword: form.handleSubmit(onSubmit),
    submitCodeRequest: codeRequestForm.handleSubmit(onRequestCode),
    submitCode: codeForm.handleSubmit(onConfirmCode),
    onResend,
    switchToCode,
    switchToPassword,
  };
}

export type SignupStep = { kind: "details" } | { kind: "codes"; pending: SignupPending };

const SIX_DIGITS = /^\d{6}$/;

/**
 * The WhatsApp marketing sentence for the number being signed up (ST-53), worded by the backend; null:
 * the market does not ask, or there is no whole number to name yet.
 */
function useWhatsAppSentence(method: AuthMethod, phone: string): string | null {
  const question = useSiteIntegrations().whatsappMarketing;
  const locale = useShopLocale();
  // The backend words a language it does not have in English; so does this.
  const text = question?.texts[locale] ?? question?.texts.en;
  if (!text || method !== "phone" || !isValidMobile(phone)) return null;
  return text.replace("{phone}", phone);
}

/**
 * Create an account in the selected market, with the email OR the mobile (the
 * Email / Phone tabs). Only that contact is sent, and nothing exists until its
 * code is entered (the backend enforces it). When the email belongs to a record
 * we already have (an earlier store account, a guest order), the code claims it:
 * "we found your account"; a proven mobile adopts imported records holding it.
 * The other contact can be added and verified later from the account.
 * `offersConsentText`: the words next to the offers box, kept with the choice.
 */
export function useRegisterForm(offersConsentText: string, feedback?: AuthFeedback) {
  const router = useLocaleRouter();
  const say = useAuthFeedback(feedback);
  const returnTo = useReturnTo();
  const access = useSignInAccess();
  const [step, setStep] = useState<SignupStep>({ kind: "details" });
  const [expired, setExpired] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);
  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchemaFor(access.passwordAtSignUp)),
    defaultValues: {
      method: access.methods[0],
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      password: "",
      marketingConsent: false,
      smsConsent: false,
      whatsappConsentText: "",
    },
  });
  const method = useWatch({ control: form.control, name: "method" });
  const phone = useWatch({ control: form.control, name: "phone" });
  const whatsAppTicked = useWatch({ control: form.control, name: "whatsappConsentText" });
  const whatsAppSentence = useWhatsAppSentence(method, phone);
  // A tick counts for the sentence it was given to: another number is a new question, unticked.
  const whatsAppAgreed = whatsAppSentence !== null && whatsAppTicked === whatsAppSentence;
  const codesForm = useForm<SignupCodesFormValues>({
    defaultValues: { emailCode: "", phoneCode: "" },
  });
  const emailCode = useWatch({ control: codesForm.control, name: "emailCode" });
  const phoneCode = useWatch({ control: codesForm.control, name: "phoneCode" });

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const id = window.setTimeout(() => setResendSeconds((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(id);
  }, [resendSeconds]);

  function onRefused(error: unknown) {
    if (isSignupExpired(error)) setExpired(true);
    say.error(error);
  }

  async function onSubmit(values: RegisterFormValues) {
    say.tries();
    try {
      const firstName = values.firstName.trim();
      const lastName = values.lastName.trim() || undefined;
      const market = newAccountMarket();
      if (!market) {
        say.notice("chooseCountry");
        return;
      }
      const pending = await registerCustomer({
        ...market,
        // The chosen contact only: one code (D139). A mobile code goes by WhatsApp: there is no
        // SMS gateway yet (decided 2026-12-09); the mobile is E.164 from its field.
        ...(values.method === "email"
          ? { email: values.email.trim() }
          : { phone: values.phone, phoneChannel: "WHATSAPP" as const }),
        ...(access.passwordAtSignUp(values.method) ? { password: values.password } : {}),
        firstName,
        lastName,
        marketingConsent: values.marketingConsent,
        ...(values.marketingConsent || values.smsConsent ? { marketingConsentText: offersConsentText } : {}),
        smsConsent: values.smsConsent,
        ...(whatsAppAgreed ? { whatsappConsent: true, whatsappConsentText: whatsAppSentence } : {}),
      });
      codesForm.reset({ emailCode: "", phoneCode: "" });
      setResendSeconds(RESEND_SECONDS);
      setExpired(false);
      setStep({ kind: "codes", pending });
      say.notice(pending.existingAccount ? "accountFound" : "signupCodesSent");
    } catch (error) {
      say.error(error);
    }
  }

  async function onConfirm(values: SignupCodesFormValues) {
    if (step.kind !== "codes") return;
    const { pending } = step;
    const needEmail = !pending.emailConfirmed;
    const needPhone = !pending.phoneConfirmed;
    let invalid = false;
    if (needEmail && !SIX_DIGITS.test(values.emailCode)) {
      codesForm.setError("emailCode", { message: formError("formError.code6Sent") });
      invalid = true;
    }
    if (needPhone && !SIX_DIGITS.test(values.phoneCode)) {
      codesForm.setError("phoneCode", { message: formError("formError.code6Sent") });
      invalid = true;
    }
    if (invalid) return;
    say.tries();
    try {
      const result = await confirmSignup({
        signupId: pending.signupId,
        ...(needEmail ? { emailCode: values.emailCode } : {}),
        ...(needPhone ? { phoneCode: values.phoneCode } : {}),
      });
      if (isSignupCompleted(result)) {
        // The first dashboard visit says "Welcome", not "Welcome back" (a new account).
        if (!result.claimedExistingAccount) markNewAccount(result.customer.id);
        applyAuthResult({ token: result.token, customer: result.customer, bag: result.bag });
        refreshCustomerScopedCaches();
        say.notice("signedUp");
        router.push(returnTo);
        return;
      }
      setStep({ kind: "codes", pending: result });
    } catch (error) {
      onRefused(error);
    }
  }

  async function onResend(target: "EMAIL" | "PHONE", phoneChannel?: PhoneCodeChannel) {
    if (step.kind !== "codes" || resendSeconds > 0) return;
    say.tries();
    try {
      const pending = await resendSignupCode({
        signupId: step.pending.signupId,
        target,
        ...(phoneChannel ? { phoneChannel } : {}),
      });
      setStep({ kind: "codes", pending });
      setResendSeconds(RESEND_SECONDS);
      say.notice("codeResent");
    } catch (error) {
      onRefused(error);
    }
  }

  return {
    form,
    submit: form.handleSubmit(onSubmit),
    methods: access.methods,
    passwordNeeded: access.passwordAtSignUp(method),
    /** The WhatsApp marketing box (ST-53): its own consent, never ticked beforehand. Null: not shown. */
    whatsApp: whatsAppSentence
      ? {
          text: whatsAppSentence,
          ticked: whatsAppAgreed,
          setTicked: (ticked: boolean) => form.setValue("whatsappConsentText", ticked ? whatsAppSentence : ""),
        }
      : null,
    /** Sign up with the email or the mobile (the Email / Phone tabs): one code, to that one (D139). */
    method,
    setMethod: (next: "email" | "phone") => {
      form.setValue("method", next);
      form.clearErrors(["email", "phone"]);
    },
    step,
    codesForm,
    emailCode,
    phoneCode,
    // Typing a code clears its error, so the next confirm is tried again.
    setEmailCode: (code: string) => {
      codesForm.clearErrors("emailCode");
      codesForm.setValue("emailCode", code, { shouldDirty: true });
    },
    setPhoneCode: (code: string) => {
      codesForm.clearErrors("phoneCode");
      codesForm.setValue("phoneCode", code, { shouldDirty: true });
    },
    submitCodes: codesForm.handleSubmit(onConfirm),
    resend: onResend,
    resendSeconds,
    /** This sign-up is over: the page offers a new one, not another code. */
    expired,
    /** Back to the details as typed. After an expired sign-up the password is asked for again. */
    startOver: () => {
      say.tries();
      if (expired) form.setValue("password", "");
      setExpired(false);
      setStep({ kind: "details" });
    },
  };
}

const verifySchema = z.object({
  code: z.string().regex(/^\d{6}$/, formError("formError.code6Sent")),
});
type VerifyFormValues = z.infer<typeof verifySchema>;

/** Confirm an email (a valid code also signs in) or finish a code sign-in (`?mode=login-code`). */
export function useVerifyForm(feedback?: AuthFeedback) {
  const router = useLocaleRouter();
  const say = useAuthFeedback(feedback);
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";
  const isLoginCode = searchParams.get("mode") === "login-code";
  const accountVerification = useSiteIntegrations().accountVerification;
  const returnTo = useReturnTo();
  const [resending, setResending] = useState(false);
  const form = useForm<VerifyFormValues>({
    resolver: zodResolver(verifySchema),
    defaultValues: { code: "" },
  });
  const codeValue = useWatch({ control: form.control, name: "code" });

  async function onSubmit(values: VerifyFormValues) {
    say.tries();
    try {
      if (isLoginCode) {
        const result = await confirmEmailLoginCode({ email, code: values.code });
        applyAuthResult(result);
        say.notice("signedIn");
        router.push(returnTo);
        return;
      }
      // A valid code also signs in, so nobody types the password twice.
      const result = await confirmEmailVerification(email, values.code, {
        signIn: true,
        socialLinkToken: readSocialLinkToken(email),
      });
      clearSocialLinkToken();
      if (result.token && result.customer) {
        applyAuthResult({ token: result.token, customer: result.customer, bag: result.bag });
        refreshCustomerScopedCaches();
        say.notice(result.socialLinked === false ? "signedInNotConnected" : "emailVerifiedSignedIn");
        router.push(returnTo);
        return;
      }
      // A backend that only verifies: finish with a normal sign-in.
      say.notice("emailVerifiedSignIn");
      router.push(`/login?returnTo=${encodeURIComponent(returnTo)}`);
    } catch (error) {
      say.error(error);
    }
  }

  async function onResend() {
    if (!email) return;
    setResending(true);
    say.tries();
    try {
      if (isLoginCode) await requestEmailLoginCode(email);
      else await requestEmailVerification(email);
      say.notice("codeResent");
    } catch (error) {
      say.error(error);
    } finally {
      setResending(false);
    }
  }

  return {
    // On when the backend says verification is on, and always when it has just
    // asked for a code (it sends here with the email): a shopper is never stuck.
    enabled: accountVerification || Boolean(email),
    email,
    form,
    codeValue,
    setCode: (code: string) => form.setValue("code", code, { shouldValidate: true, shouldDirty: true }),
    submit: form.handleSubmit(onSubmit),
    resending,
    onResend,
  };
}

/** Ask for a reset code; the reset page opens with the identifier filled in. */
export function useForgotPasswordForm(feedback?: AuthFeedback) {
  const router = useLocaleRouter();
  const searchParams = useSearchParams();
  const say = useAuthFeedback(feedback);
  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { identifier: "" },
  });

  async function onSubmit(values: ForgotPasswordFormValues) {
    say.tries();
    try {
      await forgotPassword(toLoginIdentifier(values.identifier));
      say.notice("resetCodeSent");
      // Kept out of the address (history, analytics, referrers): the reset page reads it from this tab.
      storeResetIdentifier(values.identifier);
      // Still on the way to the page the shopper signed in from (?returnTo=).
      router.push(authHrefKeepingReturn("/reset-password", searchParams.get("returnTo")));
    } catch (error) {
      say.error(error);
    }
  }

  return { form, submit: form.handleSubmit(onSubmit) };
}

/** Set a new password with the emailed reset code, then sign in again. */
export function useResetPasswordForm(feedback?: AuthFeedback) {
  const router = useLocaleRouter();
  const searchParams = useSearchParams();
  const say = useAuthFeedback(feedback);
  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { identifier: "", code: "", newPassword: "" },
  });
  const codeValue = useWatch({ control: form.control, name: "code" });
  // The identifier from "forgot password" (this tab's session storage), filled
  // in after hydration unless the shopper already typed one.
  useEffect(() => {
    const stored = readResetIdentifier();
    if (stored && !form.getValues("identifier")) form.setValue("identifier", stored);
  }, [form]);

  async function onSubmit(values: ResetPasswordFormValues) {
    say.tries();
    try {
      await resetPassword({
        identifier: toLoginIdentifier(values.identifier),
        code: values.code,
        newPassword: values.newPassword,
      });
      clearResetIdentifier();
      say.notice("passwordUpdated");
      router.push(authHrefKeepingReturn("/login", searchParams.get("returnTo")));
    } catch (error) {
      say.error(error);
    }
  }

  return {
    form,
    codeValue,
    setCode: (code: string) => form.setValue("code", code, { shouldValidate: true, shouldDirty: true }),
    submit: form.handleSubmit(onSubmit),
  };
}
