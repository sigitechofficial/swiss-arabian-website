import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { NavigationProvider } from "../NavigationProvider";
import type { NavigationPayload } from "../types/navigation";
import { useNavigation } from "./useNavigation";

/** UAE-G375: the header and footer links are in the server HTML. */
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => "en" }));
vi.mock("../api/navigation.service", () => ({
  fetchNavigation: () => new Promise(() => undefined),
}));

const payload: NavigationPayload = {
  context: { zoneId: "z", zoneCode: "URD1" },
  header: [{ id: "oud", label: "Oud", slug: null, type: "URL", href: "/collections/oud" }],
  footer: [{ id: "faq", label: "FAQ", slug: null, type: "URL", href: "/faq" }],
  metadata: { generatedAt: "2026-12-06T00:00:00Z", source: "bound_menu", cmsAvailable: true },
} as NavigationPayload;

function Links() {
  // As the header and footer do before the browser knows the shopper's market.
  const { headerNav, footerItems } = useNavigation(undefined);
  return (
    <nav>
      {[...headerNav, ...footerItems].map((item) => (
        <a key={item.id} href={item.href ?? "#"}>
          {item.label}
        </a>
      ))}
    </nav>
  );
}

function html(server: { zoneCode: string; language: string } | null) {
  const client = new QueryClient();
  return renderToString(
    <QueryClientProvider client={client}>
      <NavigationProvider value={server ? { ...server, payload } : null}>
        <Links />
      </NavigationProvider>
    </QueryClientProvider>,
  );
}

describe("menus in the server HTML (UAE-G375)", () => {
  it("draws the market's header and footer links from the server layout's menus", () => {
    const out = html({ zoneCode: "URD1", language: "en" });
    expect(out).toContain('href="/collections/oud"');
    expect(out).toContain('href="/faq"');
  });

  it("does not use menus loaded for another language", () => {
    expect(html({ zoneCode: "URD1", language: "ar" })).not.toContain("/collections/oud");
  });
});
