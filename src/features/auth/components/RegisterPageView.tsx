"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { formErrorText } from "@/lib/i18n/formErrors";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { Controller } from "react-hook-form";
import { useAuthHref, useRegisterForm } from "../hooks/useAuthForms";
import { AuthShell } from "./AuthShell";
import { AuthTermsNotice } from "./AuthTermsNotice";
import { AuthCheckbox } from "./AuthCheckbox";
import { AuthOtpField } from "./AuthOtpField";
import { AuthMethodTabs } from "./AuthMethodTabs";
import { PhoneNumberField } from "@/components/ui/PhoneNumberField";
import { AuthDivider, AuthField, AuthPasswordField, AuthSocialButtons, AuthSubmitButton } from "./AuthFormControls";

const linkButtonClass = "font-medium text-terra disabled:opacity-60";

/** Sign-up: the details, then the code sent to the email and the code sent to the mobile. */
export function RegisterPageView() {
  const loginHref = useAuthHref("/login");
  const register = useRegisterForm();
  const { form, oauthEnabled, submit, step } = register;
  const t = useShopCopy();
  const offersWanted = form.watch("marketingConsent") && form.watch("smsConsent");

  if (step.kind === "codes") {
    const { pending } = step;
    const errors = register.codesForm.formState.errors;
    const busy = register.codesForm.formState.isSubmitting;
    // Only the contacts given at sign-up have a code (the website sends the selected tab's).
    const hasEmail = pending.email !== null;
    const hasPhone = pending.phoneHint !== null;
    const heading =
      hasEmail && hasPhone
        ? t("auth.register.codesHeading")
        : hasEmail
          ? t("auth.register.codesHeadingEmail")
          : t("auth.register.codesHeadingPhone");
    const subtitle =
      hasEmail && hasPhone
        ? t(pending.existingAccount ? "auth.register.accountFoundSubtitle" : "auth.register.codesSubtitle", {
            email: pending.email ?? "",
            digits: pending.phoneHint ?? "",
          })
        : hasEmail
          ? pending.existingAccount
            ? t("auth.register.accountFoundSubtitleEmail", { email: pending.email ?? "" })
            : t("auth.login.codeSubtitle", { email: pending.email ?? "" })
          : t("auth.codeSentToMobile", { digits: pending.phoneHint ?? "" });
    return (
      <AuthShell heading={heading} subtitle={subtitle}>
        <form className="flex w-full flex-col gap-5" onSubmit={register.submitCodes} noValidate>
          {!hasEmail ? null : pending.emailConfirmed ? (
            <p className="text-[13px] text-sa-secondary">{t("auth.register.emailConfirmed")}</p>
          ) : (
            <AuthOtpField
              id="signup-email-code"
              label={t("auth.register.emailCode")}
              autoFocus
              value={register.emailCode}
              onChange={register.setEmailCode}
              error={formErrorText(t, errors.emailCode?.message)}
            />
          )}
          {!hasPhone ? null : pending.phoneConfirmed ? (
            <p className="text-[13px] text-sa-secondary">{t("auth.register.phoneConfirmed")}</p>
          ) : (
            <AuthOtpField
              id="signup-phone-code"
              label={t("auth.register.phoneCode")}
              autoFocus={!hasEmail}
              value={register.phoneCode}
              onChange={register.setPhoneCode}
              error={formErrorText(t, errors.phoneCode?.message)}
            />
          )}
          <AuthSubmitButton disabled={busy}>
            {busy ? t("auth.register.confirming") : t("auth.register.confirm")}
          </AuthSubmitButton>
          {register.resendSeconds > 0 ? (
            <p className="text-center text-[12.5px] text-sa-secondary" aria-live="polite">
              {t("auth.resendIn", { seconds: String(register.resendSeconds).padStart(2, "0") })}
            </p>
          ) : (
            <div className="flex flex-col items-center gap-2 text-[12.5px]">
              {hasEmail && !pending.emailConfirmed ? (
                <button type="button" className={linkButtonClass} onClick={() => void register.resend("EMAIL")}>
                  {t("auth.register.resendEmail")}
                </button>
              ) : null}
              {hasPhone && !pending.phoneConfirmed ? (
                <>
                  <button type="button" className={linkButtonClass} onClick={() => void register.resend("PHONE", "SMS")}>
                    {t("auth.register.resendSms")}
                  </button>
                  <button
                    type="button"
                    className={linkButtonClass}
                    onClick={() => void register.resend("PHONE", "WHATSAPP")}
                  >
                    {t("auth.register.resendWhatsApp")}
                  </button>
                </>
              ) : null}
            </div>
          )}
          <button type="button" className="text-[12.5px] text-sa-secondary underline" onClick={register.startOver}>
            {t("auth.register.startOver")}
          </button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell heading={t("auth.createAccount")} subtitle={t("auth.register.subtitle")}>
      <form className="flex w-full flex-col" onSubmit={submit} noValidate>
        {oauthEnabled ? (
          <>
            <AuthSocialButtons />
            <AuthDivider />
          </>
        ) : null}
        <div className="flex w-full flex-col gap-4">
          {/* Sign up with the email OR the mobile: only that one gets a code. The other can be
              added and verified later from the account. */}
          <AuthMethodTabs value={register.method} onChange={register.setMethod} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AuthField
              id="firstName"
              label={t("account.firstName")}
              placeholder={t("auth.firstNamePlaceholder")}
              autoComplete="given-name"
              {...form.register("firstName")}
              error={formErrorText(t, form.formState.errors.firstName?.message)}
            />
            <AuthField
              id="lastName"
              label={t("account.lastName")}
              placeholder={t("auth.lastNamePlaceholder")}
              autoComplete="family-name"
              {...form.register("lastName")}
              error={formErrorText(t, form.formState.errors.lastName?.message)}
            />
          </div>
          {register.method === "email" ? (
            <AuthField
              key="signup-email"
              id="email"
              label={t("email")}
              type="email"
              inputMode="email"
              placeholder="you@example.com"
              autoComplete="email"
              {...form.register("email")}
              error={formErrorText(t, form.formState.errors.email?.message)}
            />
          ) : (
            <Controller
              key="signup-phone"
              name="phone"
              control={form.control}
              render={({ field }) => (
                <PhoneNumberField
                  id="mobile"
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={formErrorText(t, form.formState.errors.phone?.message)}
                />
              )}
            />
          )}
          <AuthPasswordField
            id="password"
            label={t("account.password")}
            autoComplete="new-password"
            placeholder={t("auth.passwordPlaceholder")}
            {...form.register("password")}
            error={formErrorText(t, form.formState.errors.password?.message)}
          />
          {/* One box for offers by email and SMS: ticking it agrees to both channels. They are
              still stored (and sent to Insider) per channel, so the shopper can switch either off
              later in their account's communication preferences. */}
          <AuthCheckbox
            id="offersConsent"
            label={t("auth.register.offersConsent")}
            checked={offersWanted}
            onChange={(event) => {
              form.setValue("marketingConsent", event.target.checked);
              form.setValue("smsConsent", event.target.checked);
            }}
          />
        </div>
        <div className="pt-5">
          <AuthSubmitButton disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? t("auth.register.creating") : t("auth.register.create")}
          </AuthSubmitButton>
        </div>
        <p className="mt-6 text-center text-[13px] font-normal text-sa-secondary">
          {t("auth.register.already")}{" "}
          <LocaleLink className="font-medium text-terra hover:text-[var(--sa-action-primary-hover)]" href={loginHref}>
            {t("auth.signIn")}
          </LocaleLink>
        </p>
        <AuthTermsNotice />
      </form>
    </AuthShell>
  );
}
