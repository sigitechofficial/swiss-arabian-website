import { describe, expect, it } from "vitest";
import { signInHref } from "./signInHref";

describe("signInHref: sign in and come back to the page", () => {
  it("returns to the subscription page the shopper was on, with its language, query and section", () => {
    expect(signInHref("/subscriptions")).toBe("/login?returnTo=%2Fsubscriptions");
    expect(signInHref("/ar/subscriptions/SCENT-PLUS-QA?x=1#plans")).toBe(
      `/login?returnTo=${encodeURIComponent("/ar/subscriptions/SCENT-PLUS-QA?x=1#plans")}`,
    );
    expect(signInHref("/account/subscription/sub-1")).toBe(
      `/login?returnTo=${encodeURIComponent("/account/subscription/sub-1")}`,
    );
  });

  it("keeps a market's page on the shared address", () => {
    expect(signInHref("/~KWT/ar/subscriptions")).toBe(`/login?returnTo=${encodeURIComponent("/~KWT/ar/subscriptions")}`);
  });

  it("returns to the home page it was opened from, in its language and market", () => {
    expect(signInHref("/")).toBe(`/login?returnTo=${encodeURIComponent("/")}`);
    expect(signInHref("/ar")).toBe(`/login?returnTo=${encodeURIComponent("/ar")}`);
    expect(signInHref("/~KWT/ar")).toBe(`/login?returnTo=${encodeURIComponent("/~KWT/ar")}`);
  });

  it("has nowhere to return from the sign-in pages themselves", () => {
    for (const page of ["/login", "/ar/login", "/register", "/verify", "/forgot-password", "/reset-password"]) {
      expect(signInHref(page)).toBe("/login");
    }
    expect(signInHref(null)).toBe("/login");
  });

  it("never returns to another site", () => {
    expect(signInHref("//evil.example/x")).toBe("/login");
    expect(signInHref("https://evil.example")).toBe("/login");
  });
});
