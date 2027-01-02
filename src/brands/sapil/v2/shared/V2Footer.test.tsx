import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchSitePages = vi.fn();
vi.mock("@/features/site-pages/api/sitePages.service", () => ({
  fetchSitePages: (zoneCode: string) => fetchSitePages(zoneCode),
}));
vi.mock("@/features/markets/hooks/useSelectedCatalogMarket", () => ({
  useSelectedCatalogMarket: () => ({ zoneCode: "SAPIL_URD1" }),
}));
vi.mock("@/features/markets/hooks/useStorefrontMarkets", () => ({
  useStorefrontMarkets: () => ({ data: { markets: [] } }),
}));
vi.mock("@/lib/storefront/StorefrontHostProvider", () => ({ useBrandName: () => "Sapil" }));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => "en" }));
vi.mock("../../i18n/SapilCopy", () => ({ useSapilCopy: () => (key: string) => key }));
vi.mock("../shop/V2PreviewLinks", () => ({ V2PreviewLinks: () => null }));
vi.mock("../../components/shared/SapilLink", () => ({
  SapilLink: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

import { V2Footer } from "./V2Footer";

const page = (handle: string, kind = "PAGE") => ({ kind, handle, path: `/pages/${handle}` });
function show() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <V2Footer />
    </QueryClientProvider>,
  );
}
const link = () => screen.queryByText("homeV2.footCatalogue");

describe("Sapil footer: product catalogue", () => {
  beforeEach(() => fetchSitePages.mockReset());

  it("has no link while the market publishes no catalogue page", async () => {
    fetchSitePages.mockResolvedValue([page("about-us"), page("product-catalogue", "POLICY")]);
    show();
    await waitFor(() => expect(fetchSitePages).toHaveBeenCalledWith("SAPIL_URD1"));
    expect(link()).toBeNull();
    expect(screen.getByText("homeV2.footTrack")).toBeTruthy();
  });

  it("links to the page as soon as it is published", async () => {
    fetchSitePages.mockResolvedValue([page("download-product-catalogue")]);
    show();
    await waitFor(() => expect(link()?.getAttribute("href")).toBe("/pages/download-product-catalogue"));
  });
});
