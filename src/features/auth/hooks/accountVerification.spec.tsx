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
  confirmEmailVerification: vi.fn(),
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
  confirmEmailVerification: api.confirmEmailVerification,
}));
vi.mock("../lib/applyAuthSession", () => ({ applyAuthResult: vi.fn() }));
vi.mock("@/lib/auth/sessionCache", () => ({ refreshCustomerScopedCaches: vi.fn() }));

import { readSocialLinkToken, storeSocialLinkToken } from "../utils/socialLinkToken";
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

function withVerification(on: boolean, more: Partial<typeof SITE_INTEGRATIONS_OFF> = {}) {
  const value = { ...SITE_INTEGRATIONS_OFF, accountVerification: on, ...more };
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
  contacts: { email?: string; phone?: string } = { email: "a@example.test", phone: "+971501234567" },
  method: "email" | "phone" = "email",
) {
  const { result } = renderHook(() => useRegisterForm("Send me offers", feedback), { wrapper: withVerification(true) });
  act(() => {
    result.current.setMethod(method);
    result.current.form.setValue("firstName", "QA");
    result.current.form.setValue("lastName", "Shopper");
    result.current.form.setValue("email", contacts.email ?? "");
    result.current.form.setValue("phone", contacts.phone ?? "");
    result.current.form.setValue("password", "Long-enough-1");
    result.current.form.setValue("marketingConsent", consents.marketingConsent);
    result.current.form.setValue("smsConsent", consents.smsConsent);
  });
  await act(async () => {
    await result.current.submit();
  });
  return result;
}

describe("sign-up: one code, to the chosen contact, before any account (D139, identity by proof)", () => {
  it("the email tab sends the email only, with the names and consents; nothing signs in yet", async () => {
    const result = await startSignup();
    const payload = api.registerCustomer.mock.calls[0][0] as Record<string, unknown>;
    expect(payload).not.toHaveProperty("phone");
    expect(payload).not.toHaveProperty("phoneChannel");
    expect(payload).toMatchObject({
      email: "a@example.test",
      firstName: "QA",
      lastName: "Shopper",
      marketingConsent: true,
      smsConsent: false,
    });
    expect(result.current.step.kind).toBe("codes");
    expect(feedback.onNotice).toHaveBeenCalledWith("signupCodesSent");
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("the phone tab sends the mobile only (E.164), its code by WhatsApp: there is no SMS gateway", async () => {
    await startSignup(undefined, { phone: "+971501234567" }, "phone");
    const payload = api.registerCustomer.mock.calls[0][0] as Record<string, unknown>;
    expect(payload).not.toHaveProperty("email");
    expect(payload).toMatchObject({ phone: "+971501234567", phoneChannel: "WHATSAPP" });
  });

  describe("the WhatsApp marketing box (ST-53)", () => {
    const whatsappMarketing = { wordingVersion: "1", texts: { en: "News to \u2066{phone}\u2069." } };
    const open = (more = { whatsappMarketing } as Partial<typeof SITE_INTEGRATIONS_OFF>) =>
      renderHook(() => useRegisterForm("Send me offers", feedback), { wrapper: withVerification(true, more) }).result;
    const enter = (result: ReturnType<typeof open>, method: "email" | "phone", phone: string) =>
      act(() => {
        result.current.setMethod(method);
        result.current.form.setValue("firstName", "QA");
        result.current.form.setValue("phone", phone);
        result.current.form.setValue("password", "Long-enough-1");
      });

    it("is there only when the market asks and a whole mobile number is given", () => {
      const off = open({});
      enter(off, "phone", "+971501234567");
      expect(off.current.whatsApp).toBeNull();
      const on = open();
      enter(on, "phone", "+97150");
      expect(on.current.whatsApp).toBeNull();
      enter(on, "email", "+971501234567");
      expect(on.current.whatsApp).toBeNull();
      enter(on, "phone", "+971501234567");
      expect(on.current.whatsApp).toMatchObject({ ticked: false, text: "News to \u2066+971501234567\u2069." });
    });

    it("sends a yes with the sentence that was read; another number is asked again", async () => {
      const result = open();
      enter(result, "phone", "+971501234567");
      act(() => result.current.whatsApp?.setTicked(true));
      expect(result.current.whatsApp?.ticked).toBe(true);
      enter(result, "phone", "+971501234568");
      expect(result.current.whatsApp?.ticked).toBe(false);
      act(() => result.current.whatsApp?.setTicked(true));
      await act(async () => {
        await result.current.submit();
      });
      expect(api.registerCustomer.mock.calls[0][0]).toMatchObject({
        phone: "+971501234568",
        whatsappConsent: true,
        whatsappConsentText: "News to \u2066+971501234568\u2069.",
        smsConsent: false,
      });
    });

    it("sends nothing about WhatsApp without a tick", async () => {
      const result = open();
      enter(result, "phone", "+971501234567");
      await act(async () => {
        await result.current.submit();
      });
      expect(api.registerCustomer.mock.calls[0][0]).not.toHaveProperty("whatsappConsent");
    });
  });

  it("refuses without the chosen contact, so nothing is sent", async () => {
    const onPhone = await startSignup(undefined, { email: "a@example.test" }, "phone");
    expect(onPhone.current.form.getFieldState("phone").error?.message).toBe("formError.mobileRequired");
    const onEmail = await startSignup(undefined, { phone: "+971501234567" }, "email");
    expect(onEmail.current.form.getFieldState("email").error?.message).toBe("formError.emailEnter");
    expect(api.registerCustomer).not.toHaveBeenCalled();
  });

  it("with the email already confirmed, only the mobile code is needed", async () => {
    api.registerCustomer.mockResolvedValue(pending({ emailConfirmed: true }));
    const result = await startSignup();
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

  it.each([
    [true, "emailVerifiedSignedIn"],
    [false, "signedInNotConnected"],
  ])("after Google or Apple, the code also connects that account (connected: %s)", async (socialLinked, notice) => {
    nav.params = new URLSearchParams({ email: "a@example.test" });
    storeSocialLinkToken("a@example.test", "made-up-link");
    api.confirmEmailVerification.mockResolvedValue({ success: true, token: {}, customer: { id: "c" }, socialLinked });
    const { result } = renderHook(() => useVerifyForm(feedback), { wrapper: withVerification(true) });
    act(() => result.current.form.setValue("code", "123456"));
    await act(async () => {
      await result.current.submit();
    });
    expect(api.confirmEmailVerification).toHaveBeenCalledWith("a@example.test", "123456", { signIn: true, socialLinkToken: "made-up-link" });
    expect(feedback.onNotice).toHaveBeenCalledWith(notice);
    expect(readSocialLinkToken("a@example.test")).toBeNull();
  });

  it("opens the code screen whenever the backend has just asked for a code, even if the setting did not load", () => {
    nav.params = new URLSearchParams({ email: "a@example.test", returnTo: "/checkout" });
    expect(renderHook(() => useVerifyForm(feedback), { wrapper: withVerification(false) }).result.current.enabled).toBe(true);
    nav.params = new URLSearchParams();
    expect(renderHook(() => useVerifyForm(feedback), { wrapper: withVerification(false) }).result.current.enabled).toBe(false);
    expect(renderHook(() => useVerifyForm(feedback), { wrapper: withVerification(true) }).result.current.enabled).toBe(true);
  });
});
