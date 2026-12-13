import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { PublishedHomeState } from "@/features/cms/hooks/usePublishedHome";
import { SapilHomePage } from "./SapilHomePage";

const state = vi.hoisted(() => ({ home: { status: "loading" } as PublishedHomeState, locale: "fr" }));
vi.mock("@/features/cms/hooks/usePublishedHome", () => ({ usePublishedHome: () => state.home }));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => state.locale }));
vi.mock("../../i18n/SapilCopy", () => ({ useSapilCopy: () => (key: string) => key }));
vi.mock("../../components/home/SapilHomeSections", async () => {
  const { ContentText } = await import("@/lib/i18n/ContentLanguage");
  return { SapilHomeSections: () => <p data-testid="cms">{<ContentText>Seven rooms.</ContentText>}</p> };
});
vi.mock("../../components/shared/useScrollToLocationHash", () => ({ useScrollToLocationHash: () => undefined }));

const published = (locale: string): PublishedHomeState => ({
  status: "ready",
  data: {
    page: { type: "HOME", id: "home-1", variantId: "v1", locale, zoneCode: "UAE" },
    sections: [{ id: "s1", type: "HERO_GALLERY", position: 0, data: {} }],
  },
});

// B18-1: Sapil's English home on the Arabic site read "…or walk .through the whole gallery".
describe("Sapil home served in another language", () => {
  it("a French page showing the English home: the page keeps its language, the CMS text reads English", () => {
    state.locale = "fr";
    state.home = published("en-us");
    const { container } = render(<SapilHomePage />);
    // The block stays the page's (shop labels inside keep French); only the editor's text is marked.
    expect(container.querySelector("[data-cms-home]")).not.toHaveAttribute("lang");
    const text = container.querySelector("[data-testid=cms] span");
    expect(text).toHaveAttribute("lang", "en-US");
    expect(text).toHaveAttribute("dir", "ltr");
  });

  it("a home in the page's language marks nothing", () => {
    state.locale = "ar";
    state.home = published("ar");
    const { container } = render(<SapilHomePage />);
    expect(container.querySelector("[data-testid=cms] [lang]")).toBeNull();
  });
});
