import { act, renderHook } from "@testing-library/react";
import type { FormEvent } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";

vi.mock("@/lib/storefront/context", () => ({
  resolveStorefrontContext: () => ({ zoneCode: "UAE", languageCode: "ar" }),
}));

import {
  NEWSLETTER_CONSENT_VERSION,
  isNewsletterEmail,
  newsletterFailure,
  useNewsletterSignup,
} from "./useNewsletterSignup";

const submitEvent = () =>
  ({ preventDefault: () => {} }) as unknown as FormEvent<HTMLFormElement>;
const options = { source: "footer", consentText: "By signing up, you agree." };

/** The backend's answer, through the real API client. */
function backendAnswers(status: number, body: unknown) {
  const fetchMock = vi.fn(
    async () => new Response(JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

/** The real newsletter sign-up (UAE-G356): the request, the answer, the failures. */
describe("useNewsletterSignup", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("validates addresses before sending anything", async () => {
    const fetchMock = backendAnswers(200, {
      success: true,
      data: { outcome: "SUBSCRIBED" },
    });
    expect(isNewsletterEmail(" you@email.com ")).toBe(true);
    expect(isNewsletterEmail("you@")).toBe(false);
    const { result } = renderHook(() => useNewsletterSignup(options));
    act(() => result.current.setEmail("nope"));
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.invalid).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("signs up with the market, the language, the consent line and its version", async () => {
    const fetchMock = backendAnswers(200, {
      success: true,
      data: { outcome: "SUBSCRIBED" },
    });
    const onSuccess = vi.fn();
    const { result } = renderHook(() =>
      useNewsletterSignup({ ...options, onSuccess }),
    );
    act(() => result.current.setEmail(" you@email.com "));
    await act(() => result.current.onSubmit(submitEvent()));
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toMatch(/\/storefront\/newsletter\/subscribe$/);
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("Authorization")).toBeNull();
    expect(JSON.parse(String(init.body))).toEqual({
      email: "you@email.com",
      zoneCode: "UAE",
      language: "ar",
      consentVersion: NEWSLETTER_CONSENT_VERSION,
      consentText: "By signing up, you agree.",
      source: "footer",
    });
    expect(result.current.outcome).toBe("SUBSCRIBED");
    expect(onSuccess).toHaveBeenCalledWith("SUBSCRIBED", "you@email.com");
  });

  it("tells a double opt-in market's shopper to check their inbox", async () => {
    backendAnswers(200, {
      success: true,
      data: { outcome: "CONFIRMATION_SENT" },
    });
    const { result } = renderHook(() => useNewsletterSignup(options));
    act(() => result.current.setEmail("you@email.com"));
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.outcome).toBe("CONFIRMATION_SENT");
  });

  it("never shows a success when the sign-up failed, and keeps the address", async () => {
    backendAnswers(503, {
      success: false,
      error: { code: "EXTERNAL_PROVIDER_UNAVAILABLE", message: "Later." },
    });
    const { result } = renderHook(() => useNewsletterSignup(options));
    act(() => result.current.setEmail("you@email.com"));
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.outcome).toBeNull();
    expect(result.current.failure).toBe("unavailable");
    expect(result.current.email).toBe("you@email.com");
    act(() => result.current.setEmail("you@email.co"));
    expect(result.current.failure).toBeNull();
  });

  it("too many tries", async () => {
    backendAnswers(429, {
      success: false,
      error: { code: "RATE_LIMITED", message: "Too many." },
    });
    const { result } = renderHook(() => useNewsletterSignup(options));
    act(() => result.current.setEmail("you@email.com"));
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.failure).toBe("tooMany");
  });

  it("names each failure", () => {
    expect(
      newsletterFailure(new ApiClientError(429, { code: "RATE_LIMITED" })),
    ).toBe("tooMany");
    expect(newsletterFailure(new ApiClientError(503, { code: "X" }))).toBe(
      "unavailable",
    );
    expect(newsletterFailure(new ApiClientError(400, { code: "X" }))).toBe(
      "failed",
    );
    expect(newsletterFailure(new Error("offline"))).toBe("failed");
  });
});
