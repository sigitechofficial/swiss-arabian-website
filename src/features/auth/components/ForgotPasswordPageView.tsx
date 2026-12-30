"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { formErrorText } from "@/lib/i18n/formErrors";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useAuthHref, useForgotPasswordForm } from "../hooks/useAuthForms";
import { AuthRefusal, useAuthRefusal } from "./AuthRefusal";
import { AuthShell } from "./AuthShell";
import { AuthField, AuthSubmitButton } from "./AuthFormControls";
import { BusyLabel } from "@/components/ui/BusyContent";

export function ForgotPasswordPageView() {
  const { refusal, feedback } = useAuthRefusal();
  const { form, submit } = useForgotPasswordForm(feedback);
  const t = useShopCopy();
  // Back to sign in, still on the way to the page the shopper came from (?returnTo=).
  const loginHref = useAuthHref("/login");

  return (
    <AuthShell heading={t("auth.forgot.heading")} subtitle={t("auth.forgot.subtitle")}>
      <form className="flex w-full flex-col gap-5" onSubmit={submit} noValidate>
        <AuthField
          id="identifier"
          label={t("auth.emailOrPhone")}
          placeholder={t("auth.emailPlaceholder")}
          autoComplete="username"
          {...form.register("identifier")}
          error={formErrorText(t, form.formState.errors.identifier?.message)}
        />
        <AuthRefusal message={refusal} />
        <AuthSubmitButton aria-busy={Boolean(form.formState.isSubmitting) || undefined} disabled={form.formState.isSubmitting}>
          <BusyLabel busy={Boolean(form.formState.isSubmitting)} status={t("auth.sending")}>{t("auth.forgot.send")}</BusyLabel>
        </AuthSubmitButton>
        <p className="text-center text-caption font-normal text-sa-secondary">
          <LocaleLink className="font-medium text-[var(--sa-action-primary)]" href={loginHref}>
            {t("auth.backToSignIn")}
          </LocaleLink>
        </p>
      </form>
    </AuthShell>
  );
}
