/** Storefront auth types — Swagger is source of truth. */

/**
 * The session as the page gets it: the website's server takes the refresh token out of
 * the answer and keeps it in an httpOnly cookie (UAE-G369), so there is none here.
 */
export type IssuedCustomerToken = {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  sessionId: string;
  refreshExpiresIn: number;
};

export type CustomerProfileView = {
  id: string;
  email: string | null;
  phoneE164: string | null;
  firstName: string | null;
  lastName: string | null;
  fullName: string | null;
  zoneId: string | null;
  isEmailVerified: boolean;
  /** The date of birth on file (YYYY-MM-DD). Sent by the profile read only; null when none. */
  dateOfBirth?: string | null;
};

export type AuthResult = {
  token: IssuedCustomerToken;
  customer: CustomerProfileView;
  /** The guest bag's lines this sign-in added to the account's bag (D99); absent when none. */
  bag?: { mergedLines: number } | null;
};

export type EmailVerificationRequired = {
  status: "EMAIL_VERIFICATION_REQUIRED";
  email: string;
  /** After Google / Apple only: sent back with the code, so that account is connected too. */
  socialLinkToken?: string;
};

export type PasswordLoginResult = AuthResult | EmailVerificationRequired;

/** `isNewCustomer`: this sign-in created the account. */
export type SocialSignInResult = (AuthResult & { isNewCustomer?: boolean }) | EmailVerificationRequired;

export type EmailLoginCodeConfirmPayload = {
  email: string;
  code: string;
  guestToken?: string;
};

/** Where a mobile code goes. */
export type PhoneCodeChannel = "SMS" | "WHATSAPP";

/**
 * Sign-up with an email or a mobile (at least one; the website sends the selected
 * tab's): nothing is created until the code sent to each one is entered
 * (`register/confirm`).
 */
export type RegisterPayload = {
  zoneCode: string;
  email?: string;
  /** E.164. */
  phone?: string;
  phoneChannel?: PhoneCodeChannel;
  /** Left out where customers sign in with codes only. */
  password?: string;
  firstName?: string;
  lastName?: string;
  salesChannelCode?: string;
  marketingConsent?: boolean;
  /** The words next to the offers box as the shopper read them: kept with the choice. */
  marketingConsentText?: string;
  smsConsent?: boolean;
  /** Yes to WhatsApp marketing (ST-53), sent only with the sentence the shopper read, its number filled in. */
  whatsappConsent?: boolean;
  whatsappConsentText?: string;
};

/** `register` / `register/resend` / an unfinished `register/confirm`. */
export type SignupPending = {
  status: "VERIFICATION_REQUIRED";
  signupId: string;
  /** The email given; null when signing up with a mobile only (no email code). */
  email: string | null;
  /** Last two digits of the mobile, for "we sent a code to …12"; null without a mobile. */
  phoneHint: string | null;
  phoneChannel: PhoneCodeChannel | null;
  /** True once its code was entered, and when there is no email to confirm. */
  emailConfirmed: boolean;
  /** True once its code was entered, and when there is no mobile to confirm. */
  phoneConfirmed: boolean;
  /** The email belongs to a record we already have: "we found your account". */
  existingAccount: boolean;
};

export type SignupCompleted = AuthResult & {
  status: "AUTHENTICATED";
  claimedExistingAccount: boolean;
};

export type SignupConfirmResult = SignupPending | SignupCompleted;

export function isSignupCompleted(result: SignupConfirmResult): result is SignupCompleted {
  return result.status === "AUTHENTICATED";
}

/** Tokens come back only when sign-in was asked for and the backend supports it. */
export type EmailVerificationConfirmResult = {
  success: boolean;
  /** Only when a `socialLinkToken` was sent: whether the Google / Apple account is now connected. */
  socialLinked?: boolean;
} & Partial<AuthResult>;

export type LoginPayload = {
  identifier: string;
  password: string;
  guestToken?: string;
};

/** `oauth/google` and `oauth/apple`; the market says whose sign-in settings apply and where a new account belongs. */
export type SocialSignInPayload = {
  idToken: string;
  /** Apple only, at its first sign-in: names a new account. */
  firstName?: string;
  lastName?: string;
  guestToken?: string;
  zoneCode?: string;
  salesChannelCode?: string;
};

export type CustomerSessionView = {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  deviceName: string | null;
  browser: string | null;
  os: string | null;
  city: string | null;
  countryCode: string | null;
  issuedAt: string;
  lastSeenAt: string | null;
  expiresAt: string;
  current: boolean;
};

export type OtpPurpose =
  | "VERIFY_EMAIL"
  | "VERIFY_PHONE"
  | "RESET_PASSWORD"
  | "LOGIN";

export function isAuthResult(data: PasswordLoginResult): data is AuthResult {
  return "token" in data && Boolean(data.token);
}

export function isEmailVerificationRequired(
  data: PasswordLoginResult,
): data is EmailVerificationRequired {
  return "status" in data && data.status === "EMAIL_VERIFICATION_REQUIRED";
}
