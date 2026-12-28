// @vitest-environment node
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ShopLocale } from "@/lib/i18n/locales";

/**
 * The server HTML names the brand of the page's address, not the build's: sp.localhost on a Swiss
 * Arabian build said "Copyright © 2026 Swiss Arabian" until the browser changed it to Sapil (React
 * #418). No `window` here, as on the server.
 */
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/providers/MarketProvider", () => ({ useMarket: () => ({ marketId: null }) }));
vi.mock("@/features/navigation", () => ({ useNavigation: () => ({ footerItems: [], isLoading: false }) }));
vi.mock("@/features/cms/hooks/useCmsGlobalRegion", () => ({ useFooterContent: () => ({ copyrightText: null }) }));
vi.mock("@/features/support/hooks/useSupportContact", () => ({ useSupportContact: () => null }));
vi.mock("@/lib/social/brandSocialLinks", () => ({ useBrandSocialLinks: () => [] }));
vi.mock("@/features/newsletter/hooks/useNewsletterSignup", () => ({
  NEWSLETTER_FAILURE_COPY: {},
  useNewsletterSignup: () => ({ email: "", setEmail: vi.fn(), submit: vi.fn(), status: "idle", invalid: false }),
}));

vi.mock("@/lib/site/siteRegistry", () => ({ lookupSite: vi.fn() }));

import { NavbarBrand } from "@/components/layout/navbar/NavbarBrand";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ShopLocaleProvider } from "@/lib/i18n/ShopLocaleProvider";
import { fallbackBrandIdentity } from "@/lib/seo/brandIdentity";
import { verifiedRequestSiteHost } from "@/lib/site/requestSiteHost";
import { lookupSite } from "@/lib/site/siteRegistry";
import { StorefrontHostProvider, useBrand, useBrandName } from "./StorefrontHostProvider";

function serverHtml(host: string, locale: ShopLocale, node: ReactNode) {
  return renderToString(
    <StorefrontHostProvider host={host}>
      <ShopLocaleProvider locale={locale} messages={{}}>
        {node}
      </ShopLocaleProvider>
    </StorefrontHostProvider>,
  );
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_STOREFRONT_BRAND_CODE", "SWISS_ARABIAN");
  vi.stubEnv("APP_ENV", "local");
  vi.stubEnv("LOCAL_STOREFRONTS", "sp=SAPIL@sapil.test");
});
afterEach(() => vi.unstubAllEnvs());

describe("the brand in the server HTML is the address's", () => {
  it("runs without a browser, as the server does", () => {
    expect(typeof window).toBe("undefined");
  });

  it("a Sapil address: header link and footer name Sapil only", () => {
    const html = serverHtml("sp.localhost:3004", "en", <><NavbarBrand /><SiteFooter /></>);
    expect(html).toContain(`Copyright © ${new Date().getFullYear()} Sapil`);
    expect(html).not.toMatch(/Swiss Arabian/i);
  });

  it("a Sapil address in Arabic", () => {
    const html = serverHtml("sp.localhost:3004", "ar", <><NavbarBrand /><SiteFooter /></>);
    expect(html).toContain("سابيل");
    expect(html).not.toMatch(/Swiss Arabian|سويس أرابيان/i);
  });

  it("a Swiss Arabian address is unchanged", () => {
    const html = serverHtml("localhost:3004", "en", <><NavbarBrand /><SiteFooter /></>);
    expect(html).toContain(`Copyright © ${new Date().getFullYear()} Swiss Arabian`);
    expect(html).not.toMatch(/Sapil/i);
  });

  it("useBrand and useBrandName follow the address", () => {
    function Probe() {
      return <i>{`${useBrand().code}|${useBrandName()}`}</i>;
    }
    expect(serverHtml("sp.localhost:3004", "en", <Probe />)).toContain("SAPIL|Sapil");
    expect(serverHtml("localhost:3004", "ar", <Probe />)).toContain("SWISS_ARABIAN|سويس أرابيان");
  });

  it("the fallback name in titles and structured data is the address's brand", () => {
    expect(fallbackBrandIdentity("en", "sp.localhost:3004").name).toBe("Sapil");
    expect(fallbackBrandIdentity("en", "localhost:3004").name).toBe("Swiss Arabian");
  });

  it("the 404 page (outside the site tree) keeps a local Sapil address", async () => {
    vi.mocked(lookupSite).mockResolvedValue({ status: "known", site: { brandCode: "SAPIL" } as never });
    await expect(verifiedRequestSiteHost(new Headers({ host: "sp.localhost:3004" }))).resolves.toBe("sp.localhost:3004");
    expect(lookupSite).toHaveBeenCalledWith("sapil.test");
  });
});
