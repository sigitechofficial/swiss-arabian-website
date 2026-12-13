import { z } from "zod";
import { isValidPhoneNumber } from "libphonenumber-js";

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
      ctx.addIssue({ code: "custom", path: at, message: "Enter a valid email" });
    return;
  }
  if (!trimmed) ctx.addIssue({ code: "custom", path: at, message: messages.phoneMissing });
  else if (!isValidPhoneNumber(trimmed))
    ctx.addIssue({ code: "custom", path: at, message: "Enter a valid mobile number" });
}

const CONTACT_MESSAGES = { emailMissing: "Enter your email", phoneMissing: "Mobile number is required" };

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
    if (!values.password) ctx.addIssue({ code: "custom", path: ["password"], message: "Password is required" });
  });

/** One-time code sign-in: where the code goes (the email, or a verified mobile). */
export const codeRequestSchema = z
  .object({
    method: z.enum(AUTH_METHODS),
    identifier: z.string(),
  })
  .superRefine((values, ctx) => checkContact(values.method, values.identifier, ctx, "identifier", CONTACT_MESSAGES));

/**
 * Sign-up with the email AND the mobile: the backend sends a code to each and creates the
 * account only once both are proven (identity by proof). Sign-in keeps the Email / Phone tabs.
 */
export const registerSchema = z
  .object({
    firstName: z.string().trim().min(1, "First name is required"),
    /** Optional: some customers have one name only. */
    lastName: z.string().trim(),
    // Both are required by the backend (POST /storefront/auth/register): each gets a code. Checked
    // on the field, so every missing field shows at once (D100).
    email: z.string().superRefine((value, ctx) => checkContact("email", value, ctx, null, CONTACT_MESSAGES)),
    phone: z.string().superRefine((value, ctx) => checkContact("phone", value, ctx, null, CONTACT_MESSAGES)),
    password: z.string().min(8, "Password must be at least 8 characters"),
    /** Sent with the sign-up (stored as the customer's email / SMS consent). */
    marketingConsent: z.boolean(),
    smsConsent: z.boolean(),
  });

/** The sign-up codes (each optional once its own code was confirmed, or when not asked). */
export const signupCodesSchema = z.object({
  emailCode: z.string().trim(),
  phoneCode: z.string().trim(),
});

export const forgotPasswordSchema = z.object({
  identifier: z.string().min(1, "Email or phone is required"),
});

export const resetPasswordSchema = z.object({
  identifier: z.string().min(1, "Email or phone is required"),
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit reset code"),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type CodeRequestFormValues = z.infer<typeof codeRequestSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type SignupCodesFormValues = z.infer<typeof signupCodesSchema>;
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
