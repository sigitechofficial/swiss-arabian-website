"use client";

import { useState } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { formErrorText } from "@/lib/i18n/formErrors";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useForm } from "react-hook-form";
import { useChangePassword, type ChangePasswordValues } from "../hooks/useAccountPages";

import { accountBtnPrimary, accountInputClass } from "../constants/accountForm";
import { accountContainer } from "../constants/accountLayout";
import { AccountPageShell } from "./AccountPageShell";
import { AccountPageTitle } from "./AccountPageTitle";
import { PasswordRevealButton } from "@/components/ui/PasswordRevealButton";
import { tapArea } from "@/styles/tapArea";
import { BusyLabel } from "@/components/ui/BusyContent";

function PasswordField({
  id,
  label,
  autoComplete,
  error,
  register,
}: {
  id: keyof ChangePasswordValues;
  label: string;
  autoComplete: string;
  error?: string;
  register: ReturnType<typeof useForm<ChangePasswordValues>>["register"];
}) {
  const t = useShopCopy();
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;
  // The label names the field; the reveal button sits beside the input, outside the label (UAE-G923).
  return (
    <div className="block">
      <label htmlFor={id} className="mb-1.5 block text-caption font-semibold uppercase tracking-[0.08em] text-sa-muted">
        {label}
      </label>
      <span className="relative block">
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`${accountInputClass} pe-11`}
          {...register(id)}
        />
        <PasswordRevealButton
          shown={visible}
          onToggle={() => setVisible((v) => !v)}
          controls={id}
          className="absolute inset-y-0 end-0 w-11"
        />
      </span>
      {error ? (
        <span id={errorId} className="mt-1 block text-caption text-red-600">
          {formErrorText(t, error)}
        </span>
      ) : null}
    </div>
  );
}

/**
 * Security — change password. The backend revokes existing sessions on a
 * password change, so the shopper is signed out here and sent to sign in again.
 */
export function AccountSecurityPageView() {
  const {
    form: {
      register,
      formState: { errors, isSubmitting },
    },
    done,
    submit,
  } = useChangePassword();
  const t = useShopCopy();

  return (
    <AccountPageShell>
      <AccountPageTitle
        title={t("pages.title.security")}
        subtitle={t("account.security.subtitle")}
      />

      <div className={`${accountContainer} pb-20`}>
        <section className="max-w-[560px] rounded-lg border border-sa-border bg-surface p-5 sm:p-6">
          <h2 className="text-body font-semibold text-sa-primary">{t("account.security.change")}</h2>
          <p className="mt-1 text-caption text-sa-secondary">
            {t("account.security.hint")}
          </p>

          <form className="mt-5 flex flex-col gap-4" onSubmit={submit} noValidate>
            <PasswordField
              id="currentPassword"
              label={t("account.security.current")}
              autoComplete="current-password"
              error={errors.currentPassword?.message}
              register={register}
            />
            <PasswordField
              id="newPassword"
              label={t("account.security.new")}
              autoComplete="new-password"
              error={errors.newPassword?.message}
              register={register}
            />
            <PasswordField
              id="confirmPassword"
              label={t("account.security.confirm")}
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              register={register}
            />

            <div className="pt-1">
              <button aria-busy={Boolean(isSubmitting) || undefined} type="submit" className={accountBtnPrimary} disabled={isSubmitting || done}>
                <BusyLabel busy={Boolean(isSubmitting)} status={t("account.security.updating")}>{t("account.security.update")}</BusyLabel>
              </button>
            </div>
          </form>
        </section>

        <p className="mt-4 max-w-[560px] text-caption text-sa-secondary">
          {t("account.security.forgot")}{" "}
          <LocaleLink className={`${tapArea} font-semibold text-terra hover:underline`} href="/forgot-password">
            {t("account.security.reset")}
          </LocaleLink>
          {t("orders.guestEnd")}
        </p>
      </div>
    </AccountPageShell>
  );
}
