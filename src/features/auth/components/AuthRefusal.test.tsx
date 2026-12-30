import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";

const params = vi.hoisted(() => ({ value: "" }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/register",
  useSearchParams: () => new URLSearchParams(params.value),
}));
vi.mock("@/providers/MarketProvider", () => ({
  useMarket: () => ({ marketId: "UAE", catalogContext: { countryCode: "AE" } }),
}));
vi.mock("../lib/newAccountMarket", () => ({ newAccountMarket: () => ({ zoneCode: "URD1", countryCode: "AE" }) }));
const api = vi.hoisted(() => ({
  registerCustomer: vi.fn(),
  confirmSignup: vi.fn(),
  confirmEmailVerification: vi.fn(),
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
  loginCustomer: vi.fn(),
}));
vi.mock("../api/auth.service", async (orig) => ({ ...(await orig<typeof import("../api/auth.service")>()), ...api }));

import { SapilRegisterForm } from "@/brands/sapil/pages/auth/SapilAuthForms";
import { ForgotPasswordPageView } from "./ForgotPasswordPageView";
import { LoginPageView } from "./LoginPageView";
import { RegisterPageView } from "./RegisterPageView";
import { ResetPasswordPageView } from "./ResetPasswordPageView";
import { VerifyPageView } from "./VerifyPageView";

const refused = (code: string, message: string, status = 422) => new ApiClientError(status, { code, message });
const show = (page: ReactElement) => render(<QueryClientProvider client={new QueryClient()}>{page}</QueryClientProvider>);
/** A field by its id; Swiss Arabian's code is six boxes, the first takes the whole code. */
const field = (id: string) => (document.getElementById(id) ?? document.getElementById(`${id}-0`)) as HTMLInputElement;
const type = (id: string, value: string) => fireEvent.change(field(id), { target: { value } });
/** What a refused press left on the page; the toast is not mounted here, so it can only be the page's line. */
const lines = () => [...document.querySelectorAll('[role="alert"]')].map((el) => el.textContent ?? "").filter(Boolean);
const submit = () => fireEvent.submit(document.querySelector("form")!);

beforeEach(() => {
  params.value = "";
  Object.values(api).forEach((call) => call.mockReset());
  api.registerCustomer.mockResolvedValue({
    status: "VERIFICATION_REQUIRED",
    signupId: "s1",
    email: "play@example.test",
    phoneHint: null,
    phoneChannel: null,
    emailConfirmed: false,
    phoneConfirmed: true,
    existingAccount: false,
  });
});

describe.each([
  ["Swiss Arabian", <RegisterPageView key="sa" />],
  ["Sapil", <SapilRegisterForm key="sapil" />],
])("a refused sign-up code stays on the page (711): %s", (_brand, page) => {
  async function toCodes() {
    show(page);
    type("firstName", "Play");
    type("lastName", "Test");
    type("email", "play@example.test");
    if (field("password")) type("password", "Invented-pass-1");
    fireEvent.click(screen.getAllByRole("checkbox")[0]);
    submit();
    await waitFor(() => expect(field("signup-email-code")).toBeTruthy());
    type("signup-email-code", "123456");
  }

  it("expired: says so, offers only a new start, and keeps the details but not the password", async () => {
    await toCodes();
    api.confirmSignup.mockRejectedValue(refused("SIGN_UP_EXPIRED", "This sign-up has expired. Please start again."));
    submit();
    await waitFor(() => expect(lines().join()).toMatch(/expired/i));
    expect(field("signup-email-code")).toBeNull();
    await userEvent.setup().click(screen.getByRole("button", { name: "Start again" }));
    expect(field("firstName").value).toBe("Play");
    expect(field("email").value).toBe("play@example.test");
    expect(screen.getAllByRole("checkbox")[0]).toBeChecked();
    if (field("password")) expect(field("password").value).toBe("");
    expect(lines()).toEqual([]);
  });

  it.each([
    ["a wrong or old code", refused("OTP_INVALID", "This code is wrong or has expired.")],
    ["too many tries", refused("OTP_TOO_MANY_ATTEMPTS", "Too many tries. Ask for a new code.", 429)],
    ["no connection", new TypeError("Failed to fetch")],
  ])("%s: the line stays, and the next try clears it", async (_name, error) => {
    await toCodes();
    api.confirmSignup.mockRejectedValueOnce(error);
    submit();
    await waitFor(() => expect(lines()).toHaveLength(1));
    expect(field("signup-email-code")).toBeTruthy();
    api.confirmSignup.mockReturnValue(new Promise(() => {}));
    submit();
    await waitFor(() => expect(lines()).toEqual([]));
  });
});

describe("the other forms of Swiss Arabian keep the refusal on the page too (711)", () => {
  const BUSY = refused("TOO_MANY_REQUESTS", "Too many tries. Please wait a little.", 429);

  it.each([
    ["the email code page", <VerifyPageView key="v" />, api.confirmEmailVerification, { code: "123456" }],
    ["forgot password", <ForgotPasswordPageView key="f" />, api.forgotPassword, { identifier: "play@example.test" }],
    [
      "the new password",
      <ResetPasswordPageView key="r" />,
      api.resetPassword,
      { identifier: "play@example.test", code: "123456", newPassword: "Invented-pass-1" },
    ],
    ["sign in", <LoginPageView key="l" />, api.loginCustomer, { identifier: "play@example.test", password: "Invented-pass-1" }],
  ])("%s", async (_name, page, call, values) => {
    params.value = "email=play%40example.test";
    call.mockRejectedValue(BUSY);
    show(page);
    Object.entries(values).forEach(([id, value]) => type(id, value));
    submit();
    await waitFor(() => expect(lines()).toHaveLength(1));
  });
});
