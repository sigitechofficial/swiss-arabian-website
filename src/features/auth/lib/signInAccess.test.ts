import { describe, expect, it } from "vitest";
import { ALL_SIGN_IN_WAYS, type SignInWays } from "@/lib/site/siteIntegrations.types";
import { signInAccess } from "./signInAccess";

const access = (off: Array<keyof SignInWays>, accountVerification = true) =>
  signInAccess({
    accountVerification,
    signInWays: { ...ALL_SIGN_IN_WAYS, ...Object.fromEntries(off.map((way) => [way, false])) },
  });
const shown = (a: ReturnType<typeof access>) =>
  (["email", "phone"] as const).map((m) => `${m}:${a.password(m) ? "password" : ""}+${a.code(m) ? "code" : ""}`);

describe("the ways to sign in a website shows (Settings → Customer accounts)", () => {
  it("nothing changed: both contacts, each with password and code; no codes while verification is off", () => {
    const all = access([]);
    expect(all.methods).toEqual(["email", "phone"]);
    expect(all.closedMethod).toBeNull();
    expect(shown(all)).toEqual(["email:password+code", "phone:password+code"]);
    expect(shown(access([], false))).toEqual(["email:password+", "phone:password+"]);
    expect(all.passwordAtSignUp("email")).toBe(true);
  });

  it("email only: no choice of contact, and a way in for who signed up with a mobile only", () => {
    const email = access(["phonePassword", "phoneCode"]);
    expect(email.methods).toEqual(["email"]);
    expect(email.closedMethod).toBe("phone");
    expect(shown(email)[1]).toBe("phone:password+code");
  });

  it("codes only: no password to sign in or to sign up", () => {
    const codes = access(["emailPassword", "phonePassword"]);
    expect(shown(codes)).toEqual(["email:+code", "phone:+code"]);
    expect(codes.passwordAtSignUp("email")).toBe(false);
  });

  it("there is always a form, whatever the server answers", () => {
    const none = access(["emailPassword", "emailCode", "phonePassword", "phoneCode"], false);
    expect(none.methods).toEqual(["email", "phone"]);
    expect(shown(none)).toEqual(["email:password+", "phone:password+"]);
    expect(shown(access(["emailPassword"], false))[0]).toBe("email:+code");
  });
});
