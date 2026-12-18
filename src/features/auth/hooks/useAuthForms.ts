"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocaleRouter } from "@/lib/i18n/useLocaleRouter";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast, toastFailure } from "@/components/ui/Toaster";
import { toastApiError } from "@/lib/api/toastApiError";
import { refreshCustomerScopedCaches } from "@/lib/auth/sessionCache";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";
import type { MessageKey } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { resolveStorefrontContext, toAuthZoneCode } from "@/lib/storefront/context";
import { useUiStore } from "@/stores/useUiStore";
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
import {
  forgotPasswordSchema,
  codeRequestSchema,
  loginSchema,
  type AuthMethod,
  type CodeRequestFormValues,
  registerSchema,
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
  | "emailVerifiedSignIn"
  | "resetCodeSent"
  | "passwordUpdated"
  | "chooseCountry";

export type AuthFeedback = {
  onNotice?: (notice: AuthNotice) => void;
  onError?: (error: unknown) => void;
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
  emailVerifiedSignIn: "auth.notice.emailVerifiedSignIn",
  resetCodeSent: "auth.notice.resetCodeSent",
  passwordUpdated: "auth.notice.passwordUpdated",
};

function useFeedback(feedback: AuthFeedback = {}) {
  const copy = useShopCopy();
  return {
    notice: (notice: AuthNotice) => {
      if (feedback.onNotice) return feedback.onNotice(notice);
      if (notice === "chooseCountry") return toast(copy("chooseCountry"), "error");
      toast(copy(DEFAULT_NOTICES[notice]), "success");
    },
    error: (error: unknown) => (feedback.onError ? feedback.onError(error) : toastApiError(error)),
  };
}

/** Another auth page's link (sign in, register, forgot password), keeping `?returnTo=`. */
export function useAuthHref(path: "/login" | "/register" | "/forgot-password"): string {
  const searchParams = useSearchParams();
  return authHrefKeepingReturn(path, searchParams.get("returnTo"));
}

/** `?returnTo=` when it is a path on this site, else the account page. */
function useReturnTo(fallbackWhenMissing = "/account") {
  const searchParams = useSearchParams();
  return safeReturnPath(searchParams.get("returnTo"), fallbackWhenMissing);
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

/**
 * Sign in: password, or a one-time code by email (request → enter code →
 * signed in) when verification is on. Unverified accounts go to /verify.
 */
export function useLoginFlow(feedback?: AuthFeedback) {
  // Social sign-in is offered where it is on for this website's market (ADR-005 phase G).
  const site = useSiteIntegrations();
  const siteSignIn = site.signIn;
  const signInOn = Boolean(siteSignIn.google || siteSignIn.apple);
  const router = useLocaleRouter();
  const say = useFeedback(feedback);
  const copy = useShopCopy();
  const searchParams = useSearchParams();
  const returnTo = safeReturnPath(searchParams.get("returnTo"));
  const [step, setStep] = useState<LoginStep>({ kind: "password" });
  const [resendSeconds, setResendSeconds] = useState(0);

  // Email / Phone tabs: one choice for the password form and the one-time code form.
  const [method, setMethodState] = useState<AuthMethod>("email");
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { method: "email", identifier: "", password: "", remember: false },
  });
  const codeRequestForm = useForm<CodeRequestFormValues>({
    resolver: zodResolver(codeRequestSchema),
    defaultValues: { method: "email", identifier: "" },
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

  function finishLogin() {
    router.push(returnTo);
  }

  /**
   * Switch the tab. The other tab's value never carries over (an email is not a phone):
   * the field starts empty and its error goes.
   */
  function setMethod(next: AuthMethod) {
    if (next === method) return;
    setMethodState(next);
    form.reset({ ...form.getValues(), method: next, identifier: "" });
    codeRequestForm.reset({ method: next, identifier: "" });
  }

  async function onSubmit(values: LoginFormValues) {
    try {
      const result = await loginCustomer({
        // The phone tab already gives E.164; an email is sent as typed.
        identifier: values.method === "phone" ? values.identifier : toLoginIdentifier(values.identifier),
        password: values.password,
      });
      if (isEmailVerificationRequired(result)) {
        const query = new URLSearchParams({
          email: result.email,
          returnTo,
        });
        router.push(`/verify?${query.toString()}`);
        return;
      }
      if (isAuthResult(result)) {
        applyAuthResult(result);
        finishLogin();
      }
    } catch (error) {
      if (isWrongSignIn(error) && !feedback?.onError) {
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
    codeRequestForm.reset({ method, identifier: form.getValues("identifier").trim() });
    codeForm.reset({ code: "" });
    setStep({ kind: "code-request" });
  }

  /** Back to the password form, on the tab the code was for, with that email or mobile. */
  function switchToPassword(target?: { method: AuthMethod; identifier: string }) {
    if (target) {
      setMethodState(target.method);
      form.reset({ ...form.getValues(), method: target.method, identifier: target.identifier });
    }
    codeForm.reset({ code: "" });
    setStep({ kind: "password" });
  }

  async function onRequestCode(values: CodeRequestFormValues) {
    const identifier = values.identifier.trim();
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
    oauthEnabled: signInOn,
    // The backend's setting (site integrations), not a build flag.
    codeSignInEnabled: site.accountVerification,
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
 * Create an account in the selected market, with the email OR the mobile (the
 * Email / Phone tabs). Only that contact is sent, and nothing exists until its
 * code is entered (the backend enforces it). When the email belongs to a record
 * we already have (an earlier store account, a guest order), the code claims it:
 * "we found your account"; a proven mobile adopts imported records holding it.
 * The other contact can be added and verified later from the account.
 */
export function useRegisterForm(feedback?: AuthFeedback) {
  // Social sign-in is offered where it is on for this website's market (ADR-005 phase G).
  const site = useSiteIntegrations();
  const siteSignIn = site.signIn;
  const signInOn = Boolean(siteSignIn.google || siteSignIn.apple);
  const router = useLocaleRouter();
  const say = useFeedback(feedback);
  const returnTo = useReturnTo();
  const [step, setStep] = useState<SignupStep>({ kind: "details" });
  const [resendSeconds, setResendSeconds] = useState(0);
  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      method: "email",
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      password: "",
      marketingConsent: false,
      smsConsent: false,
    },
  });
  const method = useWatch({ control: form.control, name: "method" });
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

  async function onSubmit(values: RegisterFormValues) {
    try {
      const firstName = values.firstName.trim();
      const lastName = values.lastName.trim() || undefined;
      const saved = useUiStore.getState();
      const zoneCode = toAuthZoneCode(saved.catalogContext?.zoneCode || saved.selectedMarketId);
      if (!zoneCode) {
        say.notice("chooseCountry");
        return;
      }
      const context = resolveStorefrontContext({ zoneCode });
      const pending = await registerCustomer({
        zoneCode: context.zoneCode || zoneCode,
        salesChannelCode: context.salesChannelCode || undefined,
        // The chosen contact only: one code (D139). A mobile code goes by WhatsApp: there is no
        // SMS gateway yet (decided 2026-12-09); the mobile is E.164 from its field.
        ...(values.method === "email"
          ? { email: values.email.trim() }
          : { phone: values.phone, phoneChannel: "WHATSAPP" as const }),
        password: values.password,
        firstName,
        lastName,
        marketingConsent: values.marketingConsent,
        smsConsent: values.smsConsent,
      });
      codesForm.reset({ emailCode: "", phoneCode: "" });
      setResendSeconds(RESEND_SECONDS);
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
      say.error(error);
    }
  }

  async function onResend(target: "EMAIL" | "PHONE", phoneChannel?: PhoneCodeChannel) {
    if (step.kind !== "codes" || resendSeconds > 0) return;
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
      say.error(error);
    }
  }

  return {
    form,
    oauthEnabled: signInOn,
    submit: form.handleSubmit(onSubmit),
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
    startOver: () => setStep({ kind: "details" }),
  };
}

const verifySchema = z.object({
  code: z.string().regex(/^\d{6}$/, formError("formError.code6Sent")),
});
type VerifyFormValues = z.infer<typeof verifySchema>;

/** Confirm an email (a valid code also signs in) or finish a code sign-in (`?mode=login-code`). */
export function useVerifyForm(feedback?: AuthFeedback) {
  const router = useLocaleRouter();
  const say = useFeedback(feedback);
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
    try {
      if (isLoginCode) {
        const result = await confirmEmailLoginCode({ email, code: values.code });
        applyAuthResult(result);
        say.notice("signedIn");
        router.push(returnTo);
        return;
      }
      // A valid code also signs in, so nobody types the password twice.
      const result = await confirmEmailVerification(email, values.code, { signIn: true });
      if (result.token && result.customer) {
        applyAuthResult({ token: result.token, customer: result.customer, bag: result.bag });
        refreshCustomerScopedCaches();
        say.notice("emailVerifiedSignedIn");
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
  const say = useFeedback(feedback);
  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { identifier: "" },
  });

  async function onSubmit(values: ForgotPasswordFormValues) {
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
  const say = useFeedback(feedback);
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
