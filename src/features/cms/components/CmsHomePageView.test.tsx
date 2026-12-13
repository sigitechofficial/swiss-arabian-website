import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PublishedHomeState } from "../hooks/usePublishedHome";
import { CmsHomePageView } from "./CmsHomePageView";

const home = vi.hoisted(() => ({ state: { status: "loading" } as PublishedHomeState }));

vi.mock("../hooks/usePublishedHome", () => ({ usePublishedHome: () => home.state }));
// The market's token values (B13-4) come from the market providers; none needed here.
vi.mock("../hooks/useContentTokenValues", () => ({ useContentTokenValues: () => ({}) }));
vi.mock("./LegacyHomeFallback", () => ({ LegacyHomeFallback: () => <div data-testid="legacy-home" /> }));
vi.mock("./CmsSectionList", async () => {
  const { ContentText } = await import("@/lib/i18n/ContentLanguage");
  return { CmsSectionList: () => <p data-testid="cms-sections"><ContentText>Seven rooms.</ContentText></p> };
});
vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
const page = vi.hoisted(() => ({ locale: "fr" }));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => page.locale }));

describe("CmsHomePageView (UAE-G462)", () => {
  beforeEach(() => {
    home.state = { status: "loading" };
  });

  it("shows a market without a published homepage its empty state, never the old built-in home", () => {
    // The old code showed Swiss Arabian's pre-CMS home here unless a build setting said otherwise.
    home.state = { status: "empty" };
    render(<CmsHomePageView />);
    expect(screen.queryByTestId("legacy-home")).toBeNull();
    expect(screen.getByText("cms.home.empty")).toBeTruthy();
  });

  it("keeps the built-in home only while the content service cannot be reached", () => {
    home.state = { status: "error" };
    render(<CmsHomePageView />);
    expect(screen.getByTestId("legacy-home")).toBeTruthy();
  });
});

describe("a home served in another language reads in its own language and direction (B18-1)", () => {
  const published = (locale: string): PublishedHomeState => ({
    status: "ready",
    data: {
      page: { type: "HOME", id: "home-1", variantId: "v1", locale, zoneCode: "UAE" },
      sections: [{ id: "s1", type: "HERO_GALLERY", position: 0, data: {} }],
    },
  });

  it("a French page showing the English home: only the editor's text reads English", () => {
    page.locale = "fr";
    home.state = published("en-us");
    const { container } = render(<CmsHomePageView />);
    // The block keeps the page's language; the editor's text inside reads English, left to right.
    expect(container.querySelector("[data-cms-home]")).not.toHaveAttribute("lang");
    const text = container.querySelector("[data-testid=cms-sections] span");
    expect(text).toHaveAttribute("lang", "en-US");
    expect(text).toHaveAttribute("dir", "ltr");
  });

  it("a home in the page's own language gets no attributes (the page's apply)", () => {
    page.locale = "ar";
    home.state = published("ar");
    const { container } = render(<CmsHomePageView />);
    expect(container.querySelector("[data-cms-home] [lang]")).toBeNull();
  });
});
