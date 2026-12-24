import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ContentLanguageProvider } from "@/lib/i18n/ContentLanguage";
import { titleWords } from "@/lib/i18n/wordCase";
import type { CmsSection } from "../types/cmsHome.types";
import { contentLangProblems } from "@/test/contentLangGuard";
import saHome from "../__fixtures__/saHome.en.json";
import { CmsSectionList } from "./CmsSectionList";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/providers/MarketProvider", () => {
  const market = { marketId: "URD1", setMarketId: vi.fn(), regionOptions: [], languageOptions: [], contentLanguage: "en-us", catalogContext: null };
  return { useMarket: () => market, useOptionalMarket: () => market };
});

const sections = saHome.sections as unknown as CmsSection[];

// B18-1, Swiss Arabian: the published English home (dev, 2026-12-13) shown on a French page.
describe("Swiss Arabian home in the CMS fallback language", () => {
  it("marks every piece of the editor's text with the content's language, and nothing else", () => {
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <div lang="fr" dir="ltr" data-page="">
          <ContentLanguageProvider contentLocale="ar" pageLocale="fr">
            <CmsSectionList sections={sections} />
          </ContentLanguageProvider>
        </div>
      </QueryClientProvider>,
    );
    const root = container.querySelector<HTMLElement>("[data-page]")!;
    const problems = contentLangProblems(root, sections, "ar", titleWords);
    expect(problems.checked).toBeGreaterThan(10);
    expect(problems.unmarked).toEqual([]);
    expect(problems.strays).toEqual([]);
  });
});
