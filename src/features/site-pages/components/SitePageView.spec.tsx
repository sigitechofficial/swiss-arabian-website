import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { surfaceCard } from "@/styles/shopChrome";
import type { SitePage } from "../api/sitePages.service";
import { SitePageView } from "./SitePageView";

const page = (kind: SitePage["kind"]): SitePage => ({
  kind,
  handle: "privacy-policy",
  path: kind === "POLICY" ? "/policies/privacy-policy" : "/pages/privacy-policy",
  locale: "en",
  locales: ["en"],
  title: "Privacy Policy",
  bodyHtml: "<p>We keep your data safe.</p>",
  seoTitle: null,
  seoDescription: null,
  templateSuffix: null,
  updatedAt: "2026-12-15T00:00:00.000Z",
});

const card = surfaceCard.split(" ");

describe("SitePageView: legal texts sit in the shop's content card (as the return terms)", () => {
  it("a policy's body is in the card", () => {
    const { container } = render(<SitePageView page={page("POLICY")} locale="en" />);
    expect(container.querySelector(".site-page-body")).toHaveClass(...card);
  });

  it("a page the market names as a policy (imported /pages/privacy-policy) is in the card", () => {
    const { container } = render(<SitePageView page={page("PAGE")} locale="en" isPolicy />);
    expect(container.querySelector(".site-page-body")).toHaveClass(...card);
  });

  it("a plain page (our story, about) keeps the page's open layout", () => {
    const { container } = render(<SitePageView page={page("PAGE")} locale="en" />);
    expect(container.querySelector(".site-page-body")).not.toHaveClass("bg-white");
  });
});
