import { z } from "zod";
import { isValidPhoneNumber } from "libphonenumber-js";

/**
 * How the shopper identifies themselves on sign-in and sign-up: the Email / Phone tabs.
 * Phone values come from the phone field, already in E.164 (`+971501234567`).
 */
export const AUTH_METHODS = ["email", "phone"] as const;
export type AuthMethod = (typeof AUTH_METHODS)[number];

/** Checks `value` as the tab says: a valid email, or a valid mobile for its country. */
function checkContact(
  method: AuthMethod,
  value: string,
  ctx: z.RefinementCtx,
  path: string,
  messages: { emailMissing: string; phoneMissing: string },
) {
  const trimmed = value.trim();
  if (method === "email") {
    if (!trimmed) ctx.addIssue({ code: "custom", path: [path], message: messages.emailMissing });
    else if (!z.email().safeParse(trimmed).success)
      ctx.addIssue({ code: "custom", path: [path], message: "Enter a valid email" });
    return;
  }
  if (!trimmed) ctx.addIssue({ code: "custom", path: [path], message: messages.phoneMissing });
  else if (!isValidPhoneNumber(trimmed))
    ctx.addIssue({ code: "custom", path: [path], message: "Enter a valid mobile number" });
}

/** Password sign-in: the email, or the mobile (E.164), as the selected tab says. */
export const loginSchema = z
  .object({
    method: z.enum(AUTH_METHODS),
    identifier: z.string(),
    password: z.string().min(1, "Password is required"),
    remember: z.boolean().optional(),
  })
  .superRefine((values, ctx) =>
    checkContact(values.method, values.identifier, ctx, "identifier", {
      emailMissing: "Enter your email",
      phoneMissing: "Mobile number is required",
    }),
  );

/** One-time code sign-in: where the code goes (the email, or a verified mobile). */
export const codeRequestSchema = z
  .object({
    method: z.enum(AUTH_METHODS),
    identifier: z.string(),
  })
  .superRefine((values, ctx) =>
    checkContact(values.method, values.identifier, ctx, "identifier", {
      emailMissing: "Enter your email",
      phoneMissing: "Mobile number is required",
    }),
  );

/**
 * Sign-up with the email AND the mobile: the backend sends a code to each and creates the
 * account only once both are proven (identity by proof). Sign-in keeps the Email / Phone tabs.
 */
export const registerSchema = z
  .object({
    firstName: z.string().trim().min(1, "First name is required"),
    /** Optional: some customers have one name only. */
    lastName: z.string().trim(),
    email: z.string(),
    phone: z.string(),
    password: z.string().min(8, "Password must be at least 8 characters"),
    /** Sent with the sign-up (stored as the customer's email / SMS consent). */
    marketingConsent: z.boolean(),
    smsConsent: z.boolean(),
  })
  .superRefine((values, ctx) => {
    // Both are required by the backend (POST /storefront/auth/register): each gets a code.
    const messages = { emailMissing: "Enter your email", phoneMissing: "Mobile number is required" };
    checkContact("email", values.email, ctx, "email", messages);
    checkContact("phone", values.phone, ctx, "phone", messages);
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
