import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SiteIntegrationsProvider } from "@/lib/site/SiteIntegrationsProvider";
import { SITE_INTEGRATIONS_OFF } from "@/lib/site/siteIntegrations.types";
import { useUiStore } from "@/stores/useUiStore";

/**
 * Customer email verification follows the backend (site integrations), never a
 * build flag. Found in browser QA: with the backend asking for a code and the
 * website's own flag off, sign-up skipped verification and the next sign-in
 * landed on a "verification is switched off" page with no way forward.
 */
const nav = vi.hoisted(() => ({ push: vi.fn(), params: new URLSearchParams() }));
const api = vi.hoisted(() => ({
  registerCustomer: vi.fn(),
  confirmSignup: vi.fn(),
  resendSignupCode: vi.fn(),
  loginCustomer: vi.fn(),
  requestEmailLoginCode: vi.fn(),
  requestPhoneLoginCode: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push, replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/register",
  useSearchParams: () => nav.params,
}));
vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
vi.mock("@/providers/MarketProvider", () => ({ useMarket: () => ({ marketId: "UAE", catalogContext: { countryCode: "AE" } }) }));
vi.mock("../api/auth.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../api/auth.service")>()),
  registerCustomer: api.registerCustomer,
  confirmSignup: api.confirmSignup,
  resendSignupCode: api.resendSignupCode,
  loginCustomer: api.loginCustomer,
  requestEmailLoginCode: api.requestEmailLoginCode,
  requestPhoneLoginCode: api.requestPhoneLoginCode,
}));
vi.mock("../lib/applyAuthSession", () => ({ applyAuthResult: vi.fn() }));
vi.mock("@/lib/auth/sessionCache", () => ({ refreshCustomerScopedCaches: vi.fn() }));

import { useLoginFlow, useRegisterForm, useVerifyForm } from "./useAuthForms";

const feedback = { onNotice: vi.fn(), onError: vi.fn() };

function pending(overrides: Record<string, unknown> = {}) {
  return {
    status: "VERIFICATION_REQUIRED",
    signupId: "s-1",
    email: "a@example.test",
    phoneHint: "67",
    phoneChannel: "SMS",
    emailConfirmed: false,
    phoneConfirmed: false,
    existingAccount: false,
    ...overrides,
  };
}

function withVerification(on: boolean) {
  const value = { ...SITE_INTEGRATIONS_OFF, accountVerification: on };
  return function VerificationSetting({ children }: { children: ReactNode }) {
    return <SiteIntegrationsProvider value={value}>{children}</SiteIntegrationsProvider>;
  };
}

beforeEach(() => {
  nav.push.mockReset();
  nav.params = new URLSearchParams();
  api.registerCustomer.mockReset().mockResolvedValue(pending());
  api.confirmSignup.mockReset();
  api.resendSignupCode.mockReset();
  api.loginCustomer.mockReset().mockResolvedValue({ token: { accessToken: "t" }, customer: { id: "c-1" } });
  api.requestEmailLoginCode.mockReset().mockResolvedValue(undefined);
  api.requestPhoneLoginCode.mockReset().mockResolvedValue(undefined);
  useUiStore.setState({ catalogContext: { zoneCode: "URD1" } as never, selectedMarketId: "URD1" } as never);
});

async function startSignup(
  consents = { marketingConsent: true, smsConsent: false },
  method: "email" | "phone" = "email",
) {
  const { result } = renderHook(() => useRegisterForm(feedback), { wrapper: withVerification(true) });
  act(() => result.current.setMethod(method));
  act(() => {
    result.current.form.setValue("firstName", "QA");
    result.current.form.setValue("lastName", "Shopper");
    if (method === "email") result.current.form.setValue("email", "a@example.test");
    else result.current.form.setValue("phone", "+971501234567");
    result.current.form.setValue("password", "Long-enough-1");
    result.current.form.setValue("marketingConsent", consents.marketingConsent);
    result.current.form.setValue("smsConsent", consents.smsConsent);
  });
  await act(async () => {
    await result.current.submit();
  });
  return result;
}

describe("sign-up: a code to the chosen contact before any account (identity by proof)", () => {
  it("Email tab: sends the email only, with first and last name and the consents; nothing signs in yet", async () => {
    const result = await startSignup();
    const payload = api.registerCustomer.mock.calls[0][0] as Record<string, unknown>;
    expect(payload).toMatchObject({
      email: "a@example.test",
      firstName: "QA",
      lastName: "Shopper",
      marketingConsent: true,
      smsConsent: false,
    });
    expect(payload.phone).toBeUndefined();
    expect(result.current.step.kind).toBe("codes");
    expect(feedback.onNotice).toHaveBeenCalledWith("signupCodesSent");
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("Phone tab: sends the mobile only (E.164, code by SMS)", async () => {
    api.registerCustomer.mockResolvedValue(pending({ email: null, emailConfirmed: true }));
    await startSignup(undefined, "phone");
    const payload = api.registerCustomer.mock.calls[0][0] as Record<string, unknown>;
    expect(payload).toMatchObject({ phone: "+971501234567", phoneChannel: "SMS" });
    expect(payload.email).toBeUndefined();
  });

  it("a mobile-only sign-up needs the mobile code only", async () => {
    api.registerCustomer.mockResolvedValue(pending({ email: null, emailConfirmed: true }));
    const result = await startSignup(undefined, "phone");
    api.confirmSignup.mockResolvedValue({
      status: "AUTHENTICATED",
      token: { accessToken: "t" },
      customer: { id: "c-1" },
      claimedExistingAccount: false,
    });
    act(() => result.current.setPhoneCode("222222"));
    await act(async () => {
      await result.current.submitCodes();
    });
    expect(api.confirmSignup).toHaveBeenCalledWith({ signupId: "s-1", phoneCode: "222222" });
    expect(feedback.onNotice).toHaveBeenCalledWith("signedUp");
  });

  it("switching tab clears the other tab's value", async () => {
    const { result } = renderHook(() => useRegisterForm(feedback), { wrapper: withVerification(true) });
    act(() => result.current.form.setValue("email", "a@example.test"));
    act(() => result.current.setMethod("phone"));
    expect(result.current.form.getValues("email")).toBe("");
    expect(result.current.method).toBe("phone");
  });

  it("an email we already hold says 'we found your account'", async () => {
    api.registerCustomer.mockResolvedValue(pending({ existingAccount: true }));
    await startSignup();
    expect(feedback.onNotice).toHaveBeenCalledWith("accountFound");
  });

  it("needs both 6-digit codes; with one confirmed it stays on the code step", async () => {
    const result = await startSignup();
    await act(async () => {
      await result.current.submitCodes();
    });
    expect(api.confirmSignup).not.toHaveBeenCalled();

    api.confirmSignup.mockResolvedValue(pending({ emailConfirmed: true }));
    act(() => {
      result.current.setEmailCode("111111");
      result.current.setPhoneCode("222222");
    });
    await act(async () => {
      await result.current.submitCodes();
    });
    expect(api.confirmSignup).toHaveBeenCalledWith({ signupId: "s-1", emailCode: "111111", phoneCode: "222222" });
    expect(result.current.step.kind).toBe("codes");
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("both codes confirmed: signed in and sent on", async () => {
    const result = await startSignup();
    api.confirmSignup.mockResolvedValue({
      status: "AUTHENTICATED",
      token: { accessToken: "t" },
      customer: { id: "c-1" },
      claimedExistingAccount: false,
    });
    act(() => {
      result.current.setEmailCode("111111");
      result.current.setPhoneCode("222222");
    });
    await act(async () => {
      await result.current.submitCodes();
    });
    expect(feedback.onNotice).toHaveBeenCalledWith("signedUp");
    expect(nav.push).toHaveBeenCalled();
  });

  it("sign-in, Phone tab: signs in with the mobile in E.164", async () => {
    const { result } = renderHook(() => useLoginFlow(feedback), { wrapper: withVerification(true) });
    act(() => result.current.setMethod("phone"));
    act(() => {
      result.current.form.setValue("identifier", "+971501234567");
      result.current.form.setValue("password", "Long-enough-1");
    });
    await act(async () => {
      await result.current.submitPassword();
    });
    expect(api.loginCustomer).toHaveBeenCalledWith({ identifier: "+971501234567", password: "Long-enough-1" });
  });

  it("sign-in, Email tab: refuses a phone number typed as the email", async () => {
    const { result } = renderHook(() => useLoginFlow(feedback), { wrapper: withVerification(true) });
    act(() => {
      result.current.form.setValue("identifier", "0501234567");
      result.current.form.setValue("password", "Long-enough-1");
    });
    await act(async () => {
      await result.current.submitPassword();
    });
    expect(api.loginCustomer).not.toHaveBeenCalled();
  });

  it("code sign-in follows the tab: a mobile code on the Phone tab", async () => {
    const { result } = renderHook(() => useLoginFlow(feedback), { wrapper: withVerification(true) });
    act(() => result.current.setMethod("phone"));
    act(() => result.current.switchToCode());
    act(() => result.current.codeRequestForm.setValue("identifier", "+971501234567"));
    await act(async () => {
      await result.current.submitCodeRequest();
    });
    expect(api.requestPhoneLoginCode).toHaveBeenCalledWith("+971501234567");
    expect(api.requestEmailLoginCode).not.toHaveBeenCalled();
    expect(result.current.step).toEqual({ kind: "code-confirm", method: "phone", identifier: "+971501234567" });
  });

  it("offers code sign-in from the backend setting", () => {
    expect(renderHook(() => useLoginFlow(feedback), { wrapper: withVerification(true) }).result.current.codeSignInEnabled).toBe(true);
    expect(renderHook(() => useLoginFlow(feedback), { wrapper: withVerification(false) }).result.current.codeSignInEnabled).toBe(false);
  });

  it("opens the code screen whenever the backend has just asked for a code, even if the setting did not load", () => {
    nav.params = new URLSearchParams({ email: "a@example.test", returnTo: "/checkout" });
    expect(renderHook(() => useVerifyForm(feedback), { wrapper: withVerification(false) }).result.current.enabled).toBe(true);
    nav.params = new URLSearchParams();
    expect(renderHook(() => useVerifyForm(feedback), { wrapper: withVerification(false) }).result.current.enabled).toBe(false);
    expect(renderHook(() => useVerifyForm(feedback), { wrapper: withVerification(true) }).result.current.enabled).toBe(true);
  });
});
