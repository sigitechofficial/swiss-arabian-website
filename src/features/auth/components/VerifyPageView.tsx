"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { formErrorText } from "@/lib/i18n/formErrors";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useAuthHref, useVerifyForm } from "../hooks/useAuthForms";
import { AuthRefusal, useAuthRefusal } from "./AuthRefusal";
import { AuthShell } from "./AuthShell";
import { AuthSubmitButton } from "./AuthFormControls";
import { AuthOtpField } from "./AuthOtpField";
import { BusyLabel } from "@/components/ui/BusyContent";

export function VerifyPageView() {
  const { refusal, feedback } = useAuthRefusal();
  const { enabled, email, form, codeValue, setCode, submit, resending, onResend } = useVerifyForm(feedback);
  const t = useShopCopy();
  // Back to sign in, still on the way to the page the shopper came from (?returnTo=).
  const loginHref = useAuthHref("/login");

  if (!enabled) {
    return (
      <AuthShell heading={t("auth.verify.disabledHeading")} subtitle={t("auth.verify.disabled")}>
        <p className="text-center text-caption font-normal text-sa-secondary">
          <LocaleLink className="font-medium text-terra" href={loginHref}>
            {t("auth.backToSignIn")}
          </LocaleLink>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      heading={t("auth.verify.heading")}
      subtitle={email ? t("auth.verify.subtitle", { email }) : t("auth.verify.subtitleNoEmail")}
    >
      <form className="flex w-full flex-col gap-5" onSubmit={submit} noValidate>
        <AuthOtpField
          id="code"
          label={t("auth.verify.code")}
          autoFocus
          value={codeValue}
          onChange={setCode}
          error={formErrorText(t, form.formState.errors.code?.message)}
        />
        <AuthRefusal message={refusal} />
        <AuthSubmitButton aria-busy={Boolean(form.formState.isSubmitting) || undefined} disabled={form.formState.isSubmitting}>
          <BusyLabel busy={Boolean(form.formState.isSubmitting)} status={t("auth.verify.verifying")}>{t("auth.verify.submit")}</BusyLabel>
        </AuthSubmitButton>
        <p className="text-center text-caption font-normal text-sa-secondary">
          {t("auth.verify.noCode")}{" "}
          <button
            aria-busy={Boolean(resending) || undefined}
            type="button"
            className="font-medium text-terra disabled:opacity-60"
            onClick={onResend}
            disabled={resending || !email}
          >
            <BusyLabel busy={Boolean(resending)} status={t("auth.sending")}>{t("auth.verify.resend")}</BusyLabel>
          </button>
        </p>
      </form>
    </AuthShell>
  );
}
