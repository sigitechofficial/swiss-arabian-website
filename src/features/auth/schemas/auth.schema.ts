import { z } from "zod";
import { isValidPhoneNumber } from "libphonenumber-js";
import { formError } from "@/lib/i18n/formErrors";

/**
 * How the shopper identifies themselves on sign-in and sign-up: the Email / Phone tabs.
 * Phone values come from the phone field, already in E.164 (`+971501234567`).
 */
export const AUTH_METHODS = ["email", "phone"] as const;
export type AuthMethod = (typeof AUTH_METHODS)[number];

/**
 * Checks `value` as the tab says: a valid email, or a valid mobile for its country. `path`: the
 * field it belongs to (none when the check sits on the field itself).
 *
 * Every problem of a form is reported in ONE pass (D100): zod runs an object's own checks only
 * after its fields passed, so a check written there showed up only once the other fields were fixed
 * ("one error at a time"). Field checks therefore sit on the field, and a form whose check needs two
 * fields checks all of its fields in that one object check.
 */
function checkContact(
  method: AuthMethod,
  value: string,
  ctx: z.RefinementCtx,
  path: string | null,
  messages: { emailMissing: string; phoneMissing: string },
) {
  const at = path ? [path] : [];
  const trimmed = value.trim();
  if (method === "email") {
    if (!trimmed) ctx.addIssue({ code: "custom", path: at, message: messages.emailMissing });
    else if (!z.email().safeParse(trimmed).success)
      ctx.addIssue({ code: "custom", path: at, message: formError("formError.emailInvalid") });
    return;
  }
  if (!trimmed) ctx.addIssue({ code: "custom", path: at, message: messages.phoneMissing });
  else if (!isValidPhoneNumber(trimmed))
    ctx.addIssue({ code: "custom", path: at, message: formError("formError.mobileInvalid") });
}

const CONTACT_MESSAGES = { emailMissing: formError("formError.emailEnter"), phoneMissing: formError("formError.mobileRequired") };

/** Password sign-in: the email, or the mobile (E.164), as the selected tab says. */
export const loginSchema = z
  .object({
    method: z.enum(AUTH_METHODS),
    identifier: z.string(),
    password: z.string(),
    remember: z.boolean().optional(),
  })
  .superRefine((values, ctx) => {
    // Both fields in this one check, so both errors show together (D100).
    checkContact(values.method, values.identifier, ctx, "identifier", CONTACT_MESSAGES);
    if (!values.password) ctx.addIssue({ code: "custom", path: ["password"], message: formError("formError.passwordRequired") });
  });

/** One-time code sign-in: where the code goes (the email, or a verified mobile). */
export const codeRequestSchema = z
  .object({
    method: z.enum(AUTH_METHODS),
    identifier: z.string(),
  })
  .superRefine((values, ctx) => checkContact(values.method, values.identifier, ctx, "identifier", CONTACT_MESSAGES));

/**
 * Sign-up with the email OR the mobile, as the Email / Phone tab says (decided 2026-12-09, D139):
 * one code, to that contact only. The other can be added and verified later from the account.
 * Every check is in this one refinement, so all missing fields show at once (D100).
 */
const registerFields = z.object({
  method: z.enum(AUTH_METHODS),
  firstName: z.string(),
  /** Optional: some customers have one name only. */
  lastName: z.string(),
  email: z.string(),
  phone: z.string(),
  password: z.string(),
  /** Sent with the sign-up (stored as the customer's email / SMS consent). */
  marketingConsent: z.boolean(),
  smsConsent: z.boolean(),
  /** The WhatsApp marketing sentence the shopper ticked; empty: not ticked. */
  whatsappConsentText: z.string(),
});

/** `needsPassword`: whether an account with this contact signs in with a password on this website. */
export function registerSchemaFor(needsPassword: (method: AuthMethod) => boolean) {
  return registerFields.superRefine((values, ctx) => {
    if (!values.firstName.trim()) ctx.addIssue({ code: "custom", path: ["firstName"], message: formError("formError.firstNameRequired") });
    checkContact(values.method, values.method === "email" ? values.email : values.phone, ctx, values.method, CONTACT_MESSAGES);
    if (needsPassword(values.method) && values.password.length < 8)
      ctx.addIssue({ code: "custom", path: ["password"], message: formError("formError.passwordMin8") });
  });
}

export const registerSchema = registerSchemaFor(() => true);

/** The sign-up codes (each optional once its own code was confirmed, or when not asked). */
export const signupCodesSchema = z.object({
  emailCode: z.string().trim(),
  phoneCode: z.string().trim(),
});

export const forgotPasswordSchema = z.object({
  identifier: z.string().min(1, formError("formError.identifierRequired")),
});

export const resetPasswordSchema = z.object({
  identifier: z.string().min(1, formError("formError.identifierRequired")),
  code: z.string().regex(/^\d{6}$/, formError("formError.resetCode")),
  newPassword: z.string().min(8, formError("formError.passwordMin8")),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type CodeRequestFormValues = z.infer<typeof codeRequestSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type SignupCodesFormValues = z.infer<typeof signupCodesSchema>;
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
