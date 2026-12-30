"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { AuthMethodTabs } from "./AuthMethodTabs";
import { formErrorText } from "@/lib/i18n/formErrors";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { Controller } from "react-hook-form";
import { useAuthHref, useRegisterForm } from "../hooks/useAuthForms";
import { AuthRefusal, useAuthRefusal } from "./AuthRefusal";
import { AuthShell } from "./AuthShell";
import { usePendingCouponCode } from "@/features/promotions/hooks/usePendingCouponCode";
import { AuthTermsNotice } from "./AuthTermsNotice";
import { AuthCheckbox } from "./AuthCheckbox";
import { AuthOtpField } from "./AuthOtpField";
import { SocialSignIn } from "./SocialSignIn";
import { PhoneNumberField } from "@/components/ui/PhoneNumberField";
import { AuthField, AuthPasswordField, AuthSubmitButton } from "./AuthFormControls";
import { BusyLabel } from "@/components/ui/BusyContent";

const linkButtonClass = "font-medium text-terra disabled:opacity-60";

/** Sign-up: the details, then the code sent to the email and the code sent to the mobile. */
export function RegisterPageView() {
  const loginHref = useAuthHref("/login");
  const t = useShopCopy();
  const { refusal, feedback } = useAuthRefusal();
  const register = useRegisterForm(t("auth.register.offersConsent"), feedback);
  const { form, submit, step } = register;
  const pendingCoupon = usePendingCouponCode();
  const offersWanted = form.watch("marketingConsent") && form.watch("smsConsent");

  if (step.kind === "codes") {
    const { pending } = step;
    const errors = register.codesForm.formState.errors;
    const busy = register.codesForm.formState.isSubmitting;
    // Each contact given at sign-up has its own code (both are sent; one may already be confirmed).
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
    // Over: no code of this sign-up works any more, so only a new one is offered.
    if (register.expired) {
      return (
        <AuthShell heading={t("auth.createAccount")} subtitle={t("auth.register.subtitle")}>
          <div className="flex w-full flex-col gap-5">
            <AuthRefusal message={refusal} />
            <AuthSubmitButton type="button" autoFocus onClick={register.startOver}>
              {t("auth.register.startAgain")}
            </AuthSubmitButton>
          </div>
        </AuthShell>
      );
    }
    return (
      <AuthShell heading={heading} subtitle={subtitle}>
        <form className="flex w-full flex-col gap-5" onSubmit={register.submitCodes} noValidate>
          {!hasEmail ? null : pending.emailConfirmed ? (
            <p className="text-label text-sa-secondary">{t("auth.register.emailConfirmed")}</p>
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
            <p className="text-label text-sa-secondary">{t("auth.register.phoneConfirmed")}</p>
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
          <AuthRefusal message={refusal} />
          <AuthSubmitButton aria-busy={Boolean(busy) || undefined} disabled={busy}>
            <BusyLabel busy={Boolean(busy)} status={t("auth.register.confirming")}>{t("auth.register.confirm")}</BusyLabel>
          </AuthSubmitButton>
          {register.resendSeconds > 0 ? (
            <p className="text-center text-caption text-sa-secondary" aria-live="polite">
              {t("auth.resendIn", { seconds: String(register.resendSeconds).padStart(2, "0") })}
            </p>
          ) : (
            <div className="flex flex-col items-center gap-2 text-caption">
              {hasEmail && !pending.emailConfirmed ? (
                <button type="button" className={linkButtonClass} onClick={() => void register.resend("EMAIL")}>
                  {t("auth.register.resendEmail")}
                </button>
              ) : null}
              {hasPhone && !pending.phoneConfirmed ? (
                <>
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
          <button type="button" className="text-caption text-sa-secondary underline" onClick={register.startOver}>
            {t("auth.register.startOver")}
          </button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      heading={t("auth.createAccount")}
      subtitle={t("auth.register.subtitle")}
      notice={pendingCoupon ? t("promotions.coupon.waitingForSignIn", { code: pendingCoupon }) : null}
    >
      <SocialSignIn />
      <form className="flex w-full flex-col" onSubmit={submit} noValidate>
        <div className="flex w-full flex-col gap-4">
          {/* Sign up with the email OR the mobile: one code, to that one (D139). The other can be
              added and verified later from the account. */}
          <AuthMethodTabs value={register.method} onChange={register.setMethod} methods={register.methods} />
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
          {register.passwordNeeded ? (
            <AuthPasswordField
              id="password"
              label={t("account.password")}
              autoComplete="new-password"
              placeholder={t("auth.passwordPlaceholder")}
              {...form.register("password")}
              error={formErrorText(t, form.formState.errors.password?.message)}
            />
          ) : null}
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
          {register.whatsApp ? (
            <AuthCheckbox
              id="whatsappConsent"
              label={register.whatsApp.text}
              checked={register.whatsApp.ticked}
              onChange={(event) => register.whatsApp?.setTicked(event.target.checked)}
            />
          ) : null}
        </div>
        <div className="flex flex-col gap-4 pt-5">
          <AuthRefusal message={refusal} />
          <AuthSubmitButton aria-busy={Boolean(form.formState.isSubmitting) || undefined} disabled={form.formState.isSubmitting}>
            <BusyLabel busy={Boolean(form.formState.isSubmitting)} status={t("auth.register.creating")}>{t("auth.register.create")}</BusyLabel>
          </AuthSubmitButton>
        </div>
        <p className="mt-6 text-center text-label font-normal text-sa-secondary">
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
