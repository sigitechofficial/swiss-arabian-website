"use client";

import { Controller } from "react-hook-form";
import {
  useForgotPasswordForm,
  useLoginFlow,
  useRegisterForm,
  useResetPasswordForm,
  useVerifyForm,
  maskEmail,
  phoneEnding,
  useAuthHref,
} from "@/features/auth/hooks/useAuthForms";
import { AuthMethodTabs, type AuthMethodTabsLook } from "@/features/auth/components/AuthMethodTabs";
import { OtherContactLink } from "@/features/auth/components/OtherContactLink";
import { SocialSignIn, type SocialSignInLook } from "@/features/auth/components/SocialSignIn";
import type { AuthMethod } from "@/features/auth/schemas/auth.schema";
import { usePolicyLinks } from "@/features/site-pages/hooks/usePolicyLinks";
import { Button, Checkbox, Field } from "../../ui";
import { buttonClass } from "../../ui/Button";
import { cx } from "../../ui/shared";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SapilLink, richText } from "../../components/commerce/shared";
import { FormCard, FormMessage } from "../../components/account/FormCard";
import { usePendingCouponCode } from "@/features/promotions/hooks/usePendingCouponCode";
import { CodeField, PasswordField, useAuthMessages } from "../../components/account/AuthFields";
import { SapilPhoneField } from "../../components/commerce/SapilPhoneField";

function Terms() {
  const t = useSapilCopy();
  // The market's own policy pages (UAE-G457); a page it does not publish is named, not linked.
  const policies = usePolicyLinks();
  return (
    <p className="mt-[18px] text-center text-[12px] text-sapil-muted">
      {richText(t("account.authTerms"), {
        terms: policies.TERMS ? (
          <SapilLink href={policies.TERMS} className="underline">
            {t("account.authTermsLink")}
          </SapilLink>
        ) : (
          t("account.authTermsLink")
        ),
        privacy: policies.PRIVACY ? (
          <SapilLink href={policies.PRIVACY} className="underline">
            {t("account.authPrivacyLink")}
          </SapilLink>
        ) : (
          t("account.authPrivacyLink")
        ),
      })}
    </p>
  );
}

const linkButton = cx(buttonClass("link"), "!text-[14px] self-center");

/** Sapil's Email / Phone switch: a paper track, the chosen option a card chip. */
const METHOD_TABS_LOOK: AuthMethodTabsLook = {
  group: "grid w-full grid-cols-2 gap-[4px] rounded-full border border-sapil-line-2 bg-sapil-sand p-[4px]",
  option:
    "h-[34px] cursor-pointer rounded-full text-[13px] [transition:all_.18s_var(--sapil-ease)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sapil-accent disabled:cursor-default disabled:opacity-60",
  selected: "bg-sapil-card font-[500] text-sapil-ink shadow-[0_1px_2px_rgba(0,0,0,0.12)]",
  unselected: "font-[500] text-sapil-ink-2 hover:text-sapil-ink",
};

/** Around the Google and Apple buttons; what goes wrong is said in the page's own message line. */
const SOCIAL_LOOK: SocialSignInLook = {
  line: "bg-sapil-line-2",
  or: "text-[13px] text-sapil-muted",
  note: "text-[13px] text-sapil-ink-2",
  retry: cx(buttonClass("link"), "!text-[13px]"),
  error: "text-[13px] text-sapil-sale",
};

function MethodTabs({ value, onChange, methods }: { value: AuthMethod; onChange: (method: AuthMethod) => void; methods: readonly AuthMethod[] }) {
  const t = useSapilCopy();
  return (
    <AuthMethodTabs
      value={value}
      onChange={onChange}
      methods={methods}
      look={METHOD_TABS_LOOK}
      labels={{ email: t("account.authEmail"), phone: t("account.addressesPhone"), group: t("account.authEmailOrPhone") }}
    />
  );
}

/** `/login`: password sign-in, or a one-time code by email. */
export function SapilLoginForm() {
  const t = useSapilCopy();
  const registerHref = useAuthHref("/register");
  const forgotHref = useAuthHref("/forgot-password");
  const messages = useAuthMessages();
  const flow = useLoginFlow(messages.feedback);
  const { step } = flow;
  const pendingCoupon = usePendingCouponCode();
  const errors = flow.form.formState.errors;
  const otherContact = (
    <OtherContactLink
      flow={flow}
      className={linkButton}
      words={{
        only: { email: t("account.loginOnlyEmail"), phone: t("account.loginOnlyPhone") },
        back: { email: t("account.loginWithEmail"), phone: t("account.loginWithPhone") },
      }}
    />
  );

  const createAccount = (
    <>
      {t("account.loginNew")}{" "}
      <SapilLink href={registerHref} className={cx(buttonClass("link"), "!text-[14px]")}>
        {t("account.loginCreate")}
      </SapilLink>
    </>
  );
  const couponWaiting =
    pendingCoupon && !messages.message ? (
      <FormMessage tone="ok">{t("account.promoWaitingForSignIn", { code: pendingCoupon })}</FormMessage>
    ) : null;
  /** Without passwords the code form is the page itself: it says what the password form says. */
  const codeIsFirst = !flow.passwordSignInEnabled;

  if (step.kind === "code-request") {
    const codeErrors = flow.codeRequestForm.formState.errors;
    return (
      <FormCard eyebrow={t("account.loginEyebrow")} title={t("account.loginCodeTitle")} accent={t("account.loginCodeAccent")} lede={t(flow.method === "email" ? "account.loginCodeLede" : "account.loginCodeLedePhone")} footer={codeIsFirst ? createAccount : undefined}>
        {codeIsFirst ? couponWaiting : null}
        {messages.message ? <FormMessage tone={messages.message.tone}>{messages.message.text}</FormMessage> : null}
        <SocialSignIn feedback={messages.feedback} look={SOCIAL_LOOK} />
        <form onSubmit={flow.submitCodeRequest} noValidate className="flex flex-col gap-[16px]">
          <MethodTabs value={flow.method} onChange={flow.setMethod} methods={flow.methods} />
          {flow.method === "email" ? (
            <Field
              key="code-email"
              id="code-identifier"
              type="email"
              inputMode="email"
              autoComplete="username"
              label={t("account.authEmail")}
              placeholder={t("account.authEmailPlaceholder")}
              {...flow.codeRequestForm.register("identifier")}
              error={codeErrors.identifier ? t("account.authErrEmail") : undefined}
            />
          ) : (
            <Controller
              key="code-phone"
              name="identifier"
              control={flow.codeRequestForm.control}
              render={({ field }) => (
                <SapilPhoneField
                  id="code-identifier"
                  autoComplete="username"
                  label={t("account.authMobile")}
                  value={field.value}
                  onChange={field.onChange}
                  error={codeErrors.identifier ? t("account.authErrMobile") : undefined}
                />
              )}
            />
          )}
          <Button type="submit" className="w-full mt-[6px]" disabled={flow.codeRequestForm.formState.isSubmitting}>
            {flow.codeRequestForm.formState.isSubmitting ? t("account.loginCodeSending") : t(flow.method === "email" ? "account.loginCodeSend" : "account.loginCodeSendPhone")}
          </Button>
          {flow.passwordSignInEnabled ? (
            <button type="button" className={linkButton} onClick={() => flow.switchToPassword()}>
              {t("account.loginPasswordInstead")}
            </button>
          ) : null}
          {otherContact}
        </form>
        {codeIsFirst ? <Terms /> : null}
      </FormCard>
    );
  }

  if (step.kind === "code-confirm") {
    return (
      <FormCard
        eyebrow={t("account.loginEyebrow")}
        title={t("account.loginConfirmTitle")}
        accent={t("account.loginConfirmAccent")}
        lede={
          step.method === "email"
            ? t("account.loginConfirmLede", { email: maskEmail(step.identifier) })
            : t("account.loginConfirmLedePhone", { digits: phoneEnding(step.identifier) })
        }
      >
        {messages.message ? <FormMessage tone={messages.message.tone}>{messages.message.text}</FormMessage> : null}
        <form onSubmit={flow.submitCode} noValidate className="flex flex-col gap-[16px]">
          <CodeField
            id="login-code"
            autoFocus
            label={t("account.authCode")}
            value={flow.codeValue}
            onChange={(event) => flow.setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            error={flow.codeForm.formState.errors.code ? t("account.authErrCode") : undefined}
          />
          <Button type="submit" className="w-full mt-[6px]" disabled={flow.codeForm.formState.isSubmitting}>
            {flow.codeForm.formState.isSubmitting ? t("account.loginSubmitting") : t("account.loginSubmit")}
          </Button>
          <p className="text-center text-[14px] text-sapil-ink-2">
            {t("account.loginNoCode")}{" "}
            {flow.resendSeconds > 0 ? (
              <span className="font-[500]" aria-live="polite">
                {t("account.loginResendIn", { seconds: String(flow.resendSeconds).padStart(2, "0") })}
              </span>
            ) : (
              <button type="button" className={cx(buttonClass("link"), "!text-[14px]")} onClick={() => void flow.onResend()}>
                {t("account.loginResend")}
              </button>
            )}
          </p>
          <button
            type="button"
            className={linkButton}
            onClick={() => flow.switchToPassword({ method: step.method, identifier: step.identifier })}
          >
            {flow.passwordSignInEnabled ? t("account.loginBackToPassword") : t("account.loginChangeContact")}
          </button>
        </form>
      </FormCard>
    );
  }

  return (
    <FormCard
      eyebrow={t("account.loginEyebrow")}
      title={t("account.loginTitle")}
      accent={t("account.loginAccent")}
      lede={t("account.loginLede")}
      footer={createAccount}
    >
      {couponWaiting}
      {messages.message ? <FormMessage tone={messages.message.tone}>{messages.message.text}</FormMessage> : null}
      <SocialSignIn feedback={messages.feedback} look={SOCIAL_LOOK} />
      <form onSubmit={flow.submitPassword} noValidate className="flex flex-col gap-[16px]">
        <MethodTabs value={flow.method} onChange={flow.setMethod} methods={flow.methods} />
        {flow.method === "email" ? (
          <Field
            key="identifier-email"
            id="identifier"
            type="email"
            inputMode="email"
            autoComplete="username"
            label={t("account.authEmail")}
            placeholder={t("account.authEmailPlaceholder")}
            {...flow.form.register("identifier")}
            error={errors.identifier ? t("account.authErrEmail") : undefined}
          />
        ) : (
          <Controller
            key="identifier-phone"
            name="identifier"
            control={flow.form.control}
            render={({ field }) => (
              <SapilPhoneField
                id="identifier"
                autoComplete="username"
                label={t("account.authMobile")}
                value={field.value}
                onChange={field.onChange}
                error={errors.identifier ? t("account.authErrMobile") : undefined}
              />
            )}
          />
        )}
        <PasswordField
          id="password"
          autoComplete="current-password"
          label={t("account.authPassword")}
          placeholder={t("account.authPasswordPlaceholder")}
          {...flow.form.register("password")}
          error={errors.password ? t("account.authErrPassword") : undefined}
        />
        <div className="flex items-center justify-between gap-[12px]">
          <Checkbox className="!mt-0" {...flow.form.register("remember")}>
            {t("account.loginRemember")}
          </Checkbox>
          <SapilLink href={forgotHref} className={cx(buttonClass("link"), "!text-[14px]")}>
            {t("account.loginForgot")}
          </SapilLink>
        </div>
        <Button type="submit" className="w-full mt-[6px]" disabled={flow.form.formState.isSubmitting}>
          {flow.form.formState.isSubmitting ? t("account.loginSubmitting") : t("account.loginSubmit")}
        </Button>
        {flow.codeSignInEnabled ? (
          <button type="button" className={linkButton} onClick={flow.switchToCode}>
            {t("account.loginCodeInstead")}
          </button>
        ) : null}
        {otherContact}
      </form>
      <Terms />
    </FormCard>
  );
}

/** `/register`: create an account in the selected market with the email or the mobile (a code to it). */
export function SapilRegisterForm() {
  const t = useSapilCopy();
  const loginHref = useAuthHref("/login");
  const messages = useAuthMessages();
  const register = useRegisterForm(t("account.registerOffersConsent"), messages.feedback);
  const pendingCoupon = usePendingCouponCode();
  const { form, submit, step } = register;
  const errors = form.formState.errors;
  const offersWanted = form.watch("marketingConsent") && form.watch("smsConsent");

  if (step.kind === "codes") {
    const { pending } = step;
    const codeErrors = register.codesForm.formState.errors;
    const busy = register.codesForm.formState.isSubmitting;
    // Each contact given at sign-up has its own code (both are sent; one may already be confirmed).
    const hasEmail = pending.email !== null;
    const hasPhone = pending.phoneHint !== null;
    const accent =
      hasEmail && hasPhone
        ? t("account.registerCodesAccent")
        : hasEmail
          ? t("account.registerCodesAccentEmail")
          : t("account.registerCodesAccentPhone");
    const lede =
      hasEmail && hasPhone
        ? t(pending.existingAccount ? "account.registerAccountFoundLede" : "account.registerCodesLede", {
            email: pending.email ?? "",
            digits: pending.phoneHint ?? "",
          })
        : hasEmail
          ? t(pending.existingAccount ? "account.registerAccountFoundLedeEmail" : "account.registerCodesLedeEmail", {
              email: pending.email ?? "",
            })
          : t("account.registerCodesLedePhone", { digits: pending.phoneHint ?? "" });
    // Over: no code of this sign-up works any more, so only a new one is offered.
    if (register.expired) {
      return (
        <FormCard eyebrow={t("account.registerEyebrow")} title={t("account.registerTitle")} accent={t("account.registerAccent")}>
          {messages.message ? <FormMessage tone={messages.message.tone}>{messages.message.text}</FormMessage> : null}
          <Button type="button" autoFocus className="w-full mt-[6px]" onClick={register.startOver}>
            {t("account.registerStartAgain")}
          </Button>
        </FormCard>
      );
    }
    return (
      <FormCard
        eyebrow={t("account.registerEyebrow")}
        title={t("account.registerCodesTitle")}
        accent={accent}
        lede={lede}
        footer={
          <button type="button" className={linkButton} onClick={register.startOver}>
            {t("account.registerStartOver")}
          </button>
        }
      >
        {messages.message ? <FormMessage tone={messages.message.tone}>{messages.message.text}</FormMessage> : null}
        <form onSubmit={register.submitCodes} noValidate className="flex flex-col gap-[16px]">
          {!hasEmail ? null : pending.emailConfirmed ? (
            <p className="text-[14px] text-sapil-ink-2">{t("account.registerEmailConfirmed")}</p>
          ) : (
            <CodeField
              id="signup-email-code"
              autoFocus
              label={t("account.registerEmailCode")}
              value={register.emailCode}
              onChange={(event) => register.setEmailCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              error={codeErrors.emailCode ? t("account.authErrCode") : undefined}
            />
          )}
          {!hasPhone ? null : pending.phoneConfirmed ? (
            <p className="text-[14px] text-sapil-ink-2">{t("account.registerPhoneConfirmed")}</p>
          ) : (
            <CodeField
              id="signup-phone-code"
              autoFocus={!hasEmail}
              label={t("account.registerPhoneCode")}
              value={register.phoneCode}
              onChange={(event) => register.setPhoneCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              error={codeErrors.phoneCode ? t("account.authErrCode") : undefined}
            />
          )}
          <Button type="submit" className="w-full mt-[6px]" disabled={busy}>
            {busy ? t("account.registerConfirming") : t("account.registerConfirm")}
          </Button>
          {register.resendSeconds > 0 ? (
            <p className="text-center text-[14px] font-[500] text-sapil-ink-2" aria-live="polite">
              {t("account.loginResendIn", { seconds: String(register.resendSeconds).padStart(2, "0") })}
            </p>
          ) : (
            <div className="flex flex-col items-center gap-1">
              {hasEmail && !pending.emailConfirmed ? (
                <button type="button" className={linkButton} onClick={() => void register.resend("EMAIL")}>
                  {t("account.registerResendEmail")}
                </button>
              ) : null}
              {hasPhone && !pending.phoneConfirmed ? (
                <>
                  <button type="button" className={linkButton} onClick={() => void register.resend("PHONE", "WHATSAPP")}>
                    {t("account.registerResendWhatsApp")}
                  </button>
                </>
              ) : null}
            </div>
          )}
        </form>
      </FormCard>
    );
  }

  return (
    <FormCard
      eyebrow={t("account.registerEyebrow")}
      title={t("account.registerTitle")}
      accent={t("account.registerAccent")}
      lede={t("account.registerLede")}
      footer={
        <>
          {t("account.registerHave")}{" "}
          <SapilLink href={loginHref} className={cx(buttonClass("link"), "!text-[14px]")}>
            {t("account.registerSignIn")}
          </SapilLink>
        </>
      }
    >
      {pendingCoupon && !messages.message ? (
        <FormMessage tone="ok">{t("account.promoWaitingForSignIn", { code: pendingCoupon })}</FormMessage>
      ) : null}
      {messages.message ? <FormMessage tone={messages.message.tone}>{messages.message.text}</FormMessage> : null}
      <SocialSignIn feedback={messages.feedback} look={SOCIAL_LOOK} />
      <form onSubmit={submit} noValidate className="flex flex-col gap-[16px]">
        {/* Sign up with the email AND the mobile: each gets a code, and the account exists
            only once both codes are entered. */}
        {/* The email OR the mobile: one code, to that one (D139). The switch comes first, as on sign-in
            (owner 2026-12-30: between the names and the field it read as a stray box). */}
        <MethodTabs value={register.method} onChange={register.setMethod} methods={register.methods} />
        <div className="grid grid-cols-2 gap-[12px]">
          <Field
            id="firstName"
            autoComplete="given-name"
            label={t("account.profileFirstName")}
            placeholder={t("account.authFirstNamePlaceholder")}
            {...form.register("firstName")}
            error={errors.firstName ? t("account.authErrFirstName") : undefined}
          />
          <Field
            id="lastName"
            autoComplete="family-name"
            label={t("account.profileLastName")}
            placeholder={t("account.authLastNamePlaceholder")}
            {...form.register("lastName")}
          />
        </div>
        {register.method === "email" ? (
          <Field
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            label={t("account.authEmail")}
            placeholder={t("account.authEmailPlaceholder")}
            {...form.register("email")}
            error={errors.email ? t("account.authErrEmail") : undefined}
          />
        ) : (
          <Controller
            name="phone"
            control={form.control}
            render={({ field }) => (
              <SapilPhoneField
                id="mobile"
                autoComplete="tel-national"
                label={t("account.authMobile")}
                value={field.value ?? ""}
                onChange={field.onChange}
                error={errors.phone ? t("account.authErrMobile") : undefined}
              />
            )}
          />
        )}
        {register.passwordNeeded ? (
          <PasswordField
            id="password"
            autoComplete="new-password"
            label={t("account.authPassword")}
            placeholder={t("account.authNewPasswordPlaceholder")}
            {...form.register("password")}
            error={errors.password ? t("account.authErrNewPassword") : undefined}
          />
        ) : null}
        {/* One box for offers by email and SMS: ticking it agrees to both channels (still stored
            and sent to Insider per channel, so either can be switched off later in the account). */}
        <Checkbox
          checked={offersWanted}
          onChange={(event) => {
            form.setValue("marketingConsent", event.target.checked);
            form.setValue("smsConsent", event.target.checked);
          }}
        >
          {t("account.registerOffersConsent")}
        </Checkbox>
        {register.whatsApp ? (
          <Checkbox
            id="whatsappConsent"
            className="!mt-0"
            checked={register.whatsApp.ticked}
            onChange={(event) => register.whatsApp?.setTicked(event.target.checked)}
          >
            {register.whatsApp.text}
          </Checkbox>
        ) : null}
        <Button type="submit" className="w-full mt-[6px]" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? t("account.registerSubmitting") : t("account.registerSubmit")}
        </Button>
      </form>
      <Terms />
    </FormCard>
  );
}

/** `/verify`: the emailed code confirms the email (and signs in) or finishes a code sign-in. */
export function SapilVerifyForm() {
  const t = useSapilCopy();
  const loginHref = useAuthHref("/login");
  const messages = useAuthMessages();
  const verify = useVerifyForm(messages.feedback);
  const back = (
    <SapilLink href={loginHref} className={cx(buttonClass("link"), "!text-[14px]")}>
      {t("account.backToSignIn")}
    </SapilLink>
  );
  if (!verify.enabled) {
    return (
      <FormCard title={t("account.verifyTitle")} accent={t("account.verifyAccent")} lede={t("account.verifyDisabled")}>
        <p className="text-center">{back}</p>
      </FormCard>
    );
  }
  return (
    <FormCard
      eyebrow={t("account.verifyEyebrow")}
      title={t("account.verifyTitle")}
      accent={t("account.verifyAccent")}
      lede={verify.email ? t("account.verifyLede", { email: verify.email }) : t("account.verifyLedeNoEmail")}
      footer={back}
    >
      {messages.message ? <FormMessage tone={messages.message.tone}>{messages.message.text}</FormMessage> : null}
      <form onSubmit={verify.submit} noValidate className="flex flex-col gap-[16px]">
        <CodeField
          id="code"
          autoFocus
          label={t("account.authCode")}
          value={verify.codeValue}
          onChange={(event) => verify.setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
          error={verify.form.formState.errors.code ? t("account.authErrCode") : undefined}
        />
        <Button type="submit" className="w-full mt-[6px]" disabled={verify.form.formState.isSubmitting}>
          {verify.form.formState.isSubmitting ? t("account.verifySubmitting") : t("account.verifySubmit")}
        </Button>
        <button type="button" className={linkButton} onClick={() => void verify.onResend()} disabled={verify.resending || !verify.email}>
          {verify.resending ? t("account.verifyResending") : t("account.verifyResend")}
        </button>
      </form>
    </FormCard>
  );
}

/** `/forgot-password`: request a reset code. */
export function SapilForgotPasswordForm() {
  const t = useSapilCopy();
  const loginHref = useAuthHref("/login");
  const messages = useAuthMessages();
  const { form, submit } = useForgotPasswordForm(messages.feedback);
  const error = form.formState.errors.identifier;
  return (
    <FormCard
      eyebrow={t("account.forgotEyebrow")}
      title={t("account.forgotTitle")}
      accent={t("account.forgotAccent")}
      lede={t("account.forgotLede")}
      footer={
        <SapilLink href={loginHref} className={cx(buttonClass("link"), "!text-[14px]")}>
          {t("account.backToSignIn")}
        </SapilLink>
      }
    >
      {messages.message ? <FormMessage tone={messages.message.tone}>{messages.message.text}</FormMessage> : null}
      <form onSubmit={submit} noValidate className="flex flex-col gap-[16px]">
        <Field
          id="identifier"
          autoComplete="username"
          label={t("account.authEmailOrPhone")}
          placeholder={t("account.authEmailPlaceholder")}
          {...form.register("identifier")}
          error={error ? (error.type === "too_small" ? t("account.authErrIdentifier") : t("account.authErrIdentifierInvalid")) : undefined}
        />
        <Button type="submit" className="w-full mt-[6px]" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? t("account.forgotSubmitting") : t("account.forgotSubmit")}
        </Button>
      </form>
    </FormCard>
  );
}

/** `/reset-password`: the emailed code and a new password. */
export function SapilResetPasswordForm() {
  const t = useSapilCopy();
  const loginHref = useAuthHref("/login");
  const messages = useAuthMessages();
  const reset = useResetPasswordForm(messages.feedback);
  const errors = reset.form.formState.errors;
  return (
    <FormCard
      eyebrow={t("account.resetEyebrow")}
      title={t("account.resetTitle")}
      accent={t("account.resetAccent")}
      lede={t("account.resetLede")}
      footer={
        <SapilLink href={loginHref} className={cx(buttonClass("link"), "!text-[14px]")}>
          {t("account.backToSignIn")}
        </SapilLink>
      }
    >
      {messages.message ? <FormMessage tone={messages.message.tone}>{messages.message.text}</FormMessage> : null}
      <form onSubmit={reset.submit} noValidate className="flex flex-col gap-[16px]">
        <Field
          id="identifier"
          autoComplete="username"
          label={t("account.authEmailOrPhone")}
          placeholder={t("account.authEmailPlaceholder")}
          {...reset.form.register("identifier")}
          error={errors.identifier ? t("account.authErrIdentifier") : undefined}
        />
        <CodeField
          id="code"
          label={t("account.authCode")}
          value={reset.codeValue}
          onChange={(event) => reset.setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
          error={errors.code ? t("account.authErrCode") : undefined}
        />
        <PasswordField
          id="newPassword"
          autoComplete="new-password"
          label={t("account.authNewPassword")}
          placeholder={t("account.authNewPasswordPlaceholder")}
          {...reset.form.register("newPassword")}
          error={errors.newPassword ? t("account.authErrNewPassword") : undefined}
        />
        <Button type="submit" className="w-full mt-[6px]" disabled={reset.form.formState.isSubmitting}>
          {reset.form.formState.isSubmitting ? t("account.resetSubmitting") : t("account.resetSubmit")}
        </Button>
      </form>
    </FormCard>
  );
}
