"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { formErrorText } from "@/lib/i18n/formErrors";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { Controller } from "react-hook-form";
import { PhoneNumberField } from "@/components/ui/PhoneNumberField";
import { maskEmail, phoneEnding, useAuthHref, useLoginFlow } from "../hooks/useAuthForms";
import { usePendingCouponCode } from "@/features/promotions/hooks/usePendingCouponCode";
import { AuthMethodTabs } from "./AuthMethodTabs";
import { OtherContactLink } from "./OtherContactLink";
import { AuthRefusal, useAuthRefusal } from "./AuthRefusal";
import { AuthShell } from "./AuthShell";
import { AuthTermsNotice } from "./AuthTermsNotice";
import { AUTH_CHECKBOX_BOX_CLASS } from "./AuthCheckbox";
import {
  AuthField,
  AuthPasswordField,
  AuthSubmitButton,
} from "./AuthFormControls";
import { AuthOtpField } from "./AuthOtpField";
import { SocialSignIn } from "./SocialSignIn";
import { BusyLabel } from "@/components/ui/BusyContent";

const linkButtonClass =
  "mt-4 cursor-pointer text-center text-caption font-normal text-sa-primary underline underline-offset-2 hover:text-terra";

export function LoginPageView() {
  const { refusal, feedback } = useAuthRefusal();
  const flow = useLoginFlow(feedback);
  const {
    step,
    method,
    methods,
    setMethod,
    codeSignInEnabled,
    form,
    codeRequestForm,
    codeForm,
    codeValue,
    setCode,
    resendSeconds,
    submitPassword,
    submitCodeRequest,
    submitCode,
    onResend,
    switchToCode,
    switchToPassword,
    passwordSignInEnabled,
  } = flow;
  const t = useShopCopy();
  const otherContact = (
    <OtherContactLink
      flow={flow}
      className={linkButtonClass}
      words={{
        only: { email: t("auth.login.onlyEmail"), phone: t("auth.login.onlyPhone") },
        back: { email: t("auth.login.withEmail"), phone: t("auth.login.withPhone") },
      }}
    />
  );
  // A password reset still ends on the page the shopper signed in from (?returnTo=).
  const forgotHref = useAuthHref("/forgot-password");
  const pendingCoupon = usePendingCouponCode();

  const heading =
    step.kind === "code-confirm"
      ? t("auth.login.codeHeading")
      : step.kind === "code-request"
        ? t("auth.login.requestHeading")
        : t("account.welcomeBack");

  const subtitle =
    step.kind === "code-confirm"
      ? step.method === "email"
        ? t("auth.login.codeSubtitle", { email: maskEmail(step.identifier) })
        : t("auth.codeSentToMobile", { digits: phoneEnding(step.identifier) })
      : step.kind === "code-request"
        ? methods.length > 1
          ? t("auth.login.requestSubtitle")
          : t(method === "email" ? "auth.login.requestSubtitleEmail" : "auth.login.requestSubtitlePhone")
        : t("auth.login.subtitle");

  return (
    <AuthShell
      heading={heading}
      subtitle={subtitle}
      notice={pendingCoupon ? t("promotions.coupon.waitingForSignIn", { code: pendingCoupon }) : null}
    >
      {step.kind === "code-confirm" ? null : <SocialSignIn />}
      {step.kind === "password" ? (
        <form
          className="flex w-full flex-col"
          noValidate
          onSubmit={submitPassword}
        >
          <div className="flex w-full flex-col gap-4">
            <AuthMethodTabs value={method} onChange={setMethod} methods={methods} />
            {method === "email" ? (
              <AuthField
                key="identifier-email"
                id="identifier"
                label={t("email")}
                type="email"
                inputMode="email"
                placeholder={t("auth.emailPlaceholder")}
                autoComplete="username"
                {...form.register("identifier")}
                error={formErrorText(t, form.formState.errors.identifier?.message)}
              />
            ) : (
              <Controller
                key="identifier-phone"
                name="identifier"
                control={form.control}
                render={({ field }) => (
                  <PhoneNumberField
                    id="identifier"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    autoComplete="username"
                    error={formErrorText(t, form.formState.errors.identifier?.message)}
                  />
                )}
              />
            )}
            <AuthPasswordField
              id="password"
              label={t("account.password")}
              autoComplete="current-password"
              placeholder={t("auth.passwordPlaceholder")}
              {...form.register("password")}
              error={formErrorText(t, form.formState.errors.password?.message)}
            />
          </div>
          <div className="flex items-center justify-between gap-3 pb-1 pt-3">
            <label
              htmlFor="remember"
              className="flex cursor-pointer items-center gap-2 text-caption font-normal text-sa-secondary"
            >
              <input
                id="remember"
                type="checkbox"
                className={`size-[16px] ${AUTH_CHECKBOX_BOX_CLASS}`}
                {...form.register("remember")}
              />
              <span>{t("auth.remember")}</span>
            </label>
            <LocaleLink
              className="shrink-0 text-caption font-normal text-sa-primary underline underline-offset-2 hover:text-terra"
              href={forgotHref}
            >
              {t("auth.forgotLink")}
            </LocaleLink>
          </div>
          <div className="flex flex-col gap-4 pt-5">
            <AuthRefusal message={refusal} />
            <AuthSubmitButton aria-busy={Boolean(form.formState.isSubmitting) || undefined} disabled={form.formState.isSubmitting}>
              <BusyLabel busy={Boolean(form.formState.isSubmitting)} status={t("auth.signingIn")}>{t("auth.signIn")}</BusyLabel>
            </AuthSubmitButton>
          </div>
          {codeSignInEnabled ? (
            <button
              type="button"
              className={linkButtonClass}
              onClick={switchToCode}
            >
              {t("auth.login.codeInstead")}
            </button>
          ) : null}
          {otherContact}
          <AuthFooterLinks />
        </form>
      ) : null}

      {step.kind === "code-request" ? (
        <form
          className="flex w-full flex-col"
          noValidate
          onSubmit={submitCodeRequest}
        >
          <div className="flex w-full flex-col gap-4">
            <AuthMethodTabs value={method} onChange={setMethod} methods={methods} />
            {method === "email" ? (
              <AuthField
                key="code-email"
                id="code-identifier"
                label={t("email")}
                type="email"
                inputMode="email"
                placeholder={t("auth.emailPlaceholder")}
                autoComplete="username"
                {...codeRequestForm.register("identifier")}
                error={formErrorText(t, codeRequestForm.formState.errors.identifier?.message)}
              />
            ) : (
              <Controller
                key="code-phone"
                name="identifier"
                control={codeRequestForm.control}
                render={({ field }) => (
                  <PhoneNumberField
                    id="code-identifier"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    autoComplete="username"
                    error={formErrorText(t, codeRequestForm.formState.errors.identifier?.message)}
                  />
                )}
              />
            )}
          </div>
          <div className="flex flex-col gap-4 pt-5">
            <AuthRefusal message={refusal} />
            <AuthSubmitButton aria-busy={Boolean(codeRequestForm.formState.isSubmitting) || undefined} disabled={codeRequestForm.formState.isSubmitting}>
              <BusyLabel busy={Boolean(codeRequestForm.formState.isSubmitting)} status={t("auth.sending")}>{t("auth.login.emailCode")}</BusyLabel>
            </AuthSubmitButton>
          </div>
          {passwordSignInEnabled ? (
            <button
              type="button"
              className={linkButtonClass}
              onClick={() => switchToPassword()}
            >
              {t("auth.login.passwordInstead")}
            </button>
          ) : null}
          {otherContact}
          <AuthFooterLinks />
        </form>
      ) : null}

      {step.kind === "code-confirm" ? (
        <form
          className="flex w-full flex-col gap-5"
          noValidate
          onSubmit={submitCode}
        >
          <AuthOtpField
            id="login-code"
            label={t("auth.login.code")}
            autoFocus
            value={codeValue}
            onChange={setCode}
            error={formErrorText(t, codeForm.formState.errors.code?.message)}
          />
          <AuthRefusal message={refusal} />
          <AuthSubmitButton aria-busy={Boolean(codeForm.formState.isSubmitting) || undefined} disabled={codeForm.formState.isSubmitting}>
            <BusyLabel busy={Boolean(codeForm.formState.isSubmitting)} status={t("auth.signingIn")}>{t("auth.signIn")}</BusyLabel>
          </AuthSubmitButton>
          <p className="flex flex-wrap items-center justify-center gap-1 text-caption font-normal text-sa-secondary">
            <span>{t("auth.login.noCode")}</span>
            {resendSeconds > 0 ? (
              <span className="font-medium text-terra">
                {t("auth.resendIn", { seconds: String(resendSeconds).padStart(2, "0") })}
              </span>
            ) : (
              <button
                type="button"
                className="font-medium text-terra hover:underline"
                onClick={() => void onResend()}
              >
                {t("auth.resendCode")}
              </button>
            )}
          </p>
          <button
            type="button"
            className="cursor-pointer text-center text-caption font-normal text-sa-primary underline underline-offset-2 hover:text-terra"
            onClick={() => switchToPassword({ method: step.method, identifier: step.identifier })}
          >
            {passwordSignInEnabled ? t("auth.login.backToPassword") : t("auth.login.changeContact")}
          </button>
        </form>
      ) : null}
    </AuthShell>
  );
}

function AuthFooterLinks() {
  const t = useShopCopy();
  const registerHref = useAuthHref("/register");
  return (
    <>
      <p className="mt-6 text-center text-label font-normal text-sa-secondary">
        {t("auth.newTo")}{" "}
        <LocaleLink
          className="font-medium text-copper hover:text-[var(--sa-action-primary-hover)]"
          href={registerHref}
        >
          {t("auth.createAccount")}
        </LocaleLink>
      </p>
      <AuthTermsNotice />
    </>
  );
}
