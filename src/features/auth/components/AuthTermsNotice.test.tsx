import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MarketPolicies } from "@/features/site-pages/api/sitePages.service";
import { AuthTermsNotice } from "./AuthTermsNotice";

const market = vi.hoisted(() => ({ policies: {} as MarketPolicies }));

vi.mock("@/features/site-pages/hooks/usePolicyLinks", () => ({ usePolicyLinks: () => market.policies }));
vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string, params?: Record<string, string>) =>
    key === "auth.terms" ? `Agree to ${params?.terms} and ${params?.privacy}.` : key,
}));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
}));

describe("AuthTermsNotice (UAE-G457)", () => {
  beforeEach(() => {
    market.policies = {};
  });

  it("links the market's published terms and privacy pages", () => {
    // The old notice linked the brand's fixed paths, whatever the market published.
    market.policies = { TERMS: "/policies/terms-of-service", PRIVACY: "/pages/privacy-policy" };
    render(<AuthTermsNotice />);
    expect(screen.getByRole("link", { name: "checkout.legalTerms" }).getAttribute("href")).toBe(
      "/policies/terms-of-service",
    );
    expect(screen.getByRole("link", { name: "checkout.legalPrivacy" }).getAttribute("href")).toBe(
      "/pages/privacy-policy",
    );
  });

  it("names a policy the market does not publish without linking a page that is not there", () => {
    market.policies = { PRIVACY: "/pages/privacy-policy" };
    render(<AuthTermsNotice />);
    expect(screen.queryByRole("link", { name: "checkout.legalTerms" })).toBeNull();
    expect(screen.getByText(/checkout\.legalTerms/)).toBeTruthy();
  });
});
