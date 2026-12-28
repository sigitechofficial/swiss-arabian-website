import type { SignInWays, SiteIntegrations } from "@/lib/site/siteIntegrations.types";
import { AUTH_METHODS, type AuthMethod } from "../schemas/auth.schema";

/** What the sign-in and sign-up pages offer, as the store chose it (admin Settings → Customer accounts). */
export type SignInAccess = {
  /** The contacts customers sign in and sign up with here (the Email / Phone tabs). */
  methods: AuthMethod[];
  /** A contact that is off here: only for customers who have nothing else to sign in with. */
  closedMethod: AuthMethod | null;
  password: (method: AuthMethod) => boolean;
  code: (method: AuthMethod) => boolean;
  /** New accounts with this contact choose a password. */
  passwordAtSignUp: (method: AuthMethod) => boolean;
};

const WAYS = {
  email: { password: "emailPassword", code: "emailCode" },
  phone: { password: "phonePassword", code: "phoneCode" },
} as const satisfies Record<AuthMethod, { password: keyof SignInWays; code: keyof SignInWays }>;

/**
 * The server decides who may sign in; this only decides what is shown. A contact that is off keeps both
 * of its ways here, because the server still lets in a customer who has no other way.
 */
export function signInAccess({ signInWays, accountVerification }: Pick<SiteIntegrations, "signInWays" | "accountVerification">): SignInAccess {
  const on = (method: AuthMethod, way: "password" | "code") => signInWays[WAYS[method][way]];
  const open = (method: AuthMethod) => on(method, "password") || on(method, "code");
  const methods = AUTH_METHODS.filter(open);
  const password = (method: AuthMethod) => on(method, "password") || !open(method);
  return {
    methods: methods.length ? methods : [...AUTH_METHODS],
    closedMethod: methods.length ? (AUTH_METHODS.find((method) => !open(method)) ?? null) : null,
    password,
    // Codes are never sent while the server's verification is off; a page without any form helps nobody.
    code: (method) => (accountVerification ? on(method, "code") || !open(method) : !password(method)),
    passwordAtSignUp: password,
  };
}
