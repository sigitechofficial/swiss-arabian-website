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
