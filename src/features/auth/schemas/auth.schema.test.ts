import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "./auth.schema";

const paths = (result: { success: boolean; error?: { issues: Array<{ path: PropertyKey[] }> } }) =>
  (result.error?.issues ?? []).map((issue) => issue.path.join(".")).sort();

describe("auth forms show every problem at once (D100)", () => {
  it("register: an empty form names every required field in one go", () => {
    const result = registerSchema.safeParse({
      method: "email",
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      password: "",
      marketingConsent: false,
      smsConsent: false,
      whatsappConsentText: "",
    });
    // Only the chosen contact is asked for (D139): the email tab names the email, not the mobile.
    expect(paths(result)).toEqual(["email", "firstName", "password"]);
  });

  it("register: a bad mobile on the phone tab is reported with a short password", () => {
    const result = registerSchema.safeParse({
      method: "phone",
      firstName: "Sara",
      lastName: "",
      email: "nope",
      phone: "123",
      password: "short",
      marketingConsent: false,
      smsConsent: false,
      whatsappConsentText: "",
    });
    expect(paths(result)).toEqual(["password", "phone"]);
  });

  it("sign-in: the identifier and the password together", () => {
    expect(paths(loginSchema.safeParse({ method: "email", identifier: "", password: "" }))).toEqual(["identifier", "password"]);
  });

  it("valid values pass", () => {
    expect(
      registerSchema.safeParse({
        method: "email",
        firstName: "Sara",
        lastName: "",
        email: "sara@example.com",
        phone: "+971501234567",
        password: "longenough",
        marketingConsent: false,
        smsConsent: false,
        whatsappConsentText: "",
      }).success,
    ).toBe(true);
  });
});
