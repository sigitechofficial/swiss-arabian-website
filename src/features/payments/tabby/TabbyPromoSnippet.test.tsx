import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/useHydrated", () => ({ useHydrated: () => true }));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => "en" }));
vi.mock("./tabbyPromo", () => ({
  tabbyPromoConfig: () => ({ publicKey: "pk_test", merchantCode: "sa", currency: "AED", scriptBase: "https://checkout.tabby.test" }),
}));
vi.mock("@/lib/site/SiteIntegrationsProvider", () => ({ useSiteIntegrations: () => ({ paymentPromos: { tabby: {} } }) }));

import { TabbyPromoSnippet } from "./TabbyPromoSnippet";

let fire: ((visible: boolean) => void) | null = null;
class FakeObserver {
  constructor(callback: IntersectionObserverCallback) {
    fire = (visible) => callback([{ isIntersecting: visible } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }
  observe() {}
  disconnect() {}
}

describe("Tabby's promo loads only near the screen (UAE-G933)", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    vi.stubGlobal("IntersectionObserver", FakeObserver);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("adds Tabby's script only once the snippet comes near the screen", () => {
    render(<TabbyPromoSnippet amount={100} currency="AED" source="product" />);
    expect(document.querySelector("script[data-tabby-promo]")).toBeNull();
    act(() => fire?.(true));
    expect(document.querySelector("script[data-tabby-promo]")?.getAttribute("src")).toBe("https://checkout.tabby.test/tabby-promo.js");
  });
});

describe("tabbyDrewContent (Azure QA-98: an empty portal is not content)", () => {
  it("is false for Tabby's empty portal, true once it writes text or draws a picture", async () => {
    const { tabbyDrewContent } = await import("./TabbyPromoSnippet");
    const host = document.createElement("div");
    host.innerHTML = '<div><span class="styles__containerPortal"></span></div><div></div>';
    expect(tabbyDrewContent(host)).toBe(false);
    host.innerHTML = "<div><span>4 interest-free payments of AED 25</span></div>";
    expect(tabbyDrewContent(host)).toBe(true);
    host.innerHTML = '<div><img alt="" src="x.png"></div>';
    const img = host.querySelector("img")!;
    img.getBoundingClientRect = () => ({ width: 40, height: 16 }) as DOMRect;
    expect(tabbyDrewContent(host)).toBe(true);
  });
});
