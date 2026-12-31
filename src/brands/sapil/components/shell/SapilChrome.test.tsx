import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NavItem } from "@/features/navigation/types/navigation";
import { toast } from "@/components/ui/Toaster";
import { useUiStore } from "@/stores/useUiStore";
import { SapilChrome } from "./SapilChrome";
import { aed } from "@/test/money";

const nav = (id: string, type: NavItem["type"], href: string | null, children: NavItem[] = []): NavItem => ({ id, label: id, slug: null, type, href, children });
const loading = vi.hoisted(() => ({ region: false, markets: false }));
const navState = vi.hoisted(() => ({ shopByNav: undefined as unknown }));
const announce = vi.hoisted(() => ({
  items: [{ message: "New: The Scent Society", link: { type: "INTERNAL_PATH", url: "/collections/scent-society" } }] as unknown[],
}));
const settings = vi.hoisted(() => ({
  value: { zoneCode: "SAPIL_URD1", currencyCode: "AED", freeDeliveryThreshold: null as number | null, cashOnDelivery: null as boolean | null, priceEditTiers: [] as number[] },
}));

const nextNav = vi.hoisted(() => ({ pathname: "/blog", push: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => nextNav.pathname, useRouter: () => ({ push: nextNav.push }) }));
vi.mock("@/providers/MarketProvider", () => {
  const market = { marketId: "SAPIL_URD1", setMarketId: vi.fn(), regionOptions: [{ id: "SAPIL_URD1", label: "Sapil UAE" }], languageOptions: [{ id: "en", label: "English", lang: "en" }, { id: "ar", label: "العربية", lang: "ar" }], contentLanguage: "en-us", catalogContext: null };
  return { useMarket: () => market, useOptionalMarket: () => market };
});
vi.mock("@/features/navigation", () => ({
  useNavigation: () => ({
    headerNav: [
      nav("Blogs", "URL", "/blog"),
      nav("Collections", "URL", "/collections", [nav("Sarab", "COLLECTION", "/collections/sarab")]),
    ],
    // undefined: a hook result without the field, like an older backend's payload
    ...(navState.shopByNav === undefined ? {} : { shopByNav: navState.shopByNav }),
    footerItems: [nav("Help", "URL", null, [nav("Track your order", "URL", "/track")])],
    isLoading: false,
  }),
}));
vi.mock("@/features/markets/hooks/useMarketSettings", () => ({ useMarketSettings: () => settings.value }));
vi.mock("@/features/markets/hooks/useStorefrontMarkets", () => ({
  useStorefrontMarkets: () => ({ data: loading.markets ? undefined : { markets: [] }, isError: false }),
}));
vi.mock("@/features/cms/hooks/useCmsGlobalRegion", () => ({
  useCmsGlobalRegion: () => ({ data: loading.region ? undefined : { sections: [] }, isError: false }),
  useAnnouncementBar: () => ({ items: announce.items, rotationIntervalMs: null, backgroundColor: null, textColor: null }),
  useFooterContent: () => ({ newsletterHeading: null, newsletterPlaceholder: null, newsletterButtonLabel: null, copyrightText: null, showPaymentBadges: true }),
}));
vi.mock("@/lib/social/brandSocialLinks", () => ({ useBrandSocialLinks: () => [] }));
vi.mock("@/features/support/hooks/useSupportContact", () => ({ useSupportContact: () => null }));
vi.mock("@/lib/site/SiteIntegrationsProvider", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useSiteIntegrations: () => ({ paymentBadges: [], paymentBadgeNames: {} }),
}));
vi.mock("@/features/search/hooks/useNewLaunchesPreview", () => ({ useNewLaunchesPreview: () => [] }));
vi.mock("@/hooks/useLanguageSwitch", () => ({ useLanguageSwitch: () => ({ languageId: "en", setLanguageId: vi.fn() }) }));
import { useAuthStore } from "@/stores/useAuthStore";
vi.mock("@/features/search/hooks/useHeaderSearch", () => ({
  useHeaderSearch: () => ({ open: false, setOpen: vi.fn(), query: "", setQuery: vi.fn(), hits: [], search: { total: 0, isLoading: false, isError: false }, goToResults: vi.fn(), completions: [], named: [], reading: null }),
  trackSuggestionPick: vi.fn(),
}));
vi.mock("@/features/cart/components/CartSideSheet", () => ({ CartSideSheet: () => <div data-testid="bag" /> }));
vi.mock("@/features/promotions/components/GiftChoiceHost", () => ({ GiftChoiceHost: () => null }));

// As in a Sapil build.
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_STOREFRONT_BRAND_CODE", "SAPIL");
  useAuthStore.setState({ user: null, isAuthenticated: false, bootstrapped: true });
  settings.value = { ...settings.value, freeDeliveryThreshold: null, cashOnDelivery: null, priceEditTiers: [] };
  loading.region = false;
  loading.markets = false;
  navState.shopByNav = undefined;
  announce.items = [{ message: "New: The Scent Society", link: { type: "INTERNAL_PATH", url: "/collections/scent-society" } }];
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never;
  HTMLDialogElement.prototype.showModal ??= function () {};
});

afterEach(() => {
  vi.unstubAllEnvs();
  nextNav.pathname = "/blog";
  nextNav.push.mockReset();
  window.history.replaceState(null, "", "/");
});

/** The phone menu's quick links (the Shop by chips), once the menu is open. */
const quickLinks = () => within(screen.getByRole("dialog", { name: "Menu" })).getByRole("group", { name: "Quick links", hidden: true });

describe("SapilChrome", () => {
  it("signs in from the header and the phone menu and comes back to the same page, query and section (626)", () => {
    nextNav.pathname = "/~SAPIL_KSA/ar/blog";
    window.history.replaceState(null, "", "/~SAPIL_KSA/ar/blog?topic=oud#new");
    render(<SapilChrome>page</SapilChrome>);
    const header = screen.getByRole("link", { name: "Log in and your orders" });
    const menu = screen.getByText("Log in · Your orders");
    for (const link of [header, menu]) {
      nextNav.push.mockReset();
      expect(link).toHaveAttribute("href", `/~SAPIL_KSA/ar/login?returnTo=${encodeURIComponent("/~SAPIL_KSA/ar/blog")}`);
      fireEvent.click(link);
      expect(nextNav.push).toHaveBeenCalledWith(`/~SAPIL_KSA/ar/login?returnTo=${encodeURIComponent("/~SAPIL_KSA/ar/blog?topic=oud#new")}`);
    }
  });

  it("draws the v9 chrome from shared data, with no Swiss Arabian text", () => {
    const { container } = render(<SapilChrome>page</SapilChrome>);
    expect(screen.getByRole("link", { name: "New: The Scent Society" })).toHaveAttribute("href", "/collections/scent-society");
    const main = screen.getByRole("navigation", { name: "Main" });
    expect(within(main).getByRole("link", { name: "Blogs" })).toHaveAttribute("aria-current", "page");
    // No Shop by row under the header (owner 2026-12-30): its links are the phone menu's quick links.
    expect(screen.queryByRole("navigation", { name: "Shop by" })).toBeNull();
    expect(screen.getByRole("link", { name: "Track your order" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bag, 0 items" })).toBeInTheDocument();
    expect(screen.getByTestId("bag")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/swiss arabian/i);
    // no market delivery data: the info text stays hidden (never hard-coded)
    expect(screen.queryByText(/Free delivery/)).toBeNull();
  });

  it("names the account link from the signed-in state, the same state that picks where it goes", () => {
    const { unmount } = render(<SapilChrome>page</SapilChrome>);
    expect(screen.getByRole("link", { name: "Log in and your orders" }).getAttribute("href")).toMatch(/login/);
    expect(screen.getByText("Log in · Your orders").getAttribute("href")).toMatch(/login/);
    expect(screen.queryByRole("link", { name: "Your account and orders" })).toBeNull();
    unmount();

    useAuthStore.setState({ user: { id: "c1", email: "c1@example.test" }, isAuthenticated: true, bootstrapped: true });
    render(<SapilChrome>page</SapilChrome>);
    expect(screen.getByRole("link", { name: "Your account and orders" })).toHaveAttribute("href", "/account");
    expect(screen.getByText("Your account · Your orders")).toHaveAttribute("href", "/account");
    expect(screen.queryByRole("link", { name: "Log in and your orders" })).toBeNull();
    expect(screen.queryByText("Log in · Your orders")).toBeNull();
  });

  it("draws both account links until the session is known; the page's signed-in mark picks one (no flash)", () => {
    useAuthStore.setState({ user: null, isAuthenticated: false, bootstrapped: false });
    render(<SapilChrome>page</SapilChrome>);
    const icon = screen.getByRole("link", { name: "Your account and orders" });
    expect(icon).toHaveAttribute("href", "/account");
    expect(icon.closest("[data-session-view]")).toHaveAttribute("data-session-view", "signed-in");
    expect(screen.getByRole("link", { name: "Log in and your orders" }).closest("[data-session-view]")).toHaveAttribute("data-session-view", "signed-out");
    expect(screen.getByText("Your account · Your orders").closest("[data-session-view]")).toHaveAttribute("data-session-view", "signed-in");
  });

  it("holds the announcement row's height while its data loads (no layout shift); no Shop by row at all", () => {
    loading.region = true;
    loading.markets = true;
    const { container, rerender } = render(<SapilChrome>page</SapilChrome>);
    expect(container.querySelector('[data-sapil-reserve="announce"]')).not.toBeNull();
    expect(container.querySelector('[data-sapil-reserve="shop-by"]')).toBeNull();
    loading.region = false;
    loading.markets = false;
    rerender(<SapilChrome>page</SapilChrome>);
    expect(container.querySelector("[data-sapil-reserve]")).toBeNull();
    expect(screen.queryByRole("navigation", { name: "Shop by" })).toBeNull();
    expect(screen.getByRole("link", { name: "New: The Scent Society" })).toBeInTheDocument();
  });

  it("shows the price edit chip in the phone menu's quick links and no delivery note (owner 2026-12-29)", () => {
    settings.value = { ...settings.value, freeDeliveryThreshold: 100, cashOnDelivery: true, priceEditTiers: [50, 99, 199] };
    render(<SapilChrome>page</SapilChrome>);
    expect(screen.queryByText(`Free delivery from ${aed("100")} · Pay on delivery`)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(within(quickLinks()).getByRole("link", { name: `Under ${aed("99")}`, hidden: true })).toHaveAttribute("href", "/products?under=99");
  });

  it("opens the bag, search and phone menu, and shows shared toasts", () => {
    render(<SapilChrome>page</SapilChrome>);
    fireEvent.click(screen.getByRole("button", { name: "Bag, 0 items" }));
    expect(useUiStore.getState().cartOpen).toBe(true);
    fireEvent.click(screen.getAllByRole("button", { name: "Search" })[0]);
    expect(useUiStore.getState().searchOpen).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(screen.getByRole("dialog", { name: "Menu" })).not.toHaveAttribute("inert");
    act(() => toast("Saved to wishlist"));
    expect(screen.getAllByRole("status").some((el) => el.textContent === "Saved to wishlist")).toBe(true);
  });

  it("draws the Shop by chips from the market's Shop-by menu: any linked item, in order, at most 8, sale chip last", () => {
    settings.value = { ...settings.value, priceEditTiers: [50, 99, 199] };
    navState.shopByNav = [
      nav("For her", "COLLECTION", "/collections/for-her"),
      nav("Find your mood", "URL", "/#mood"),
      nav("Gifts", "CATEGORY", "/categories/gifts"),
      nav("Sarab EDP", "PRODUCT", "/products/sarab-edp"),
      nav("No link", "GROUP_HEADER", null),
      ...Array.from({ length: 6 }, (_, i) => nav(`Extra ${i}`, "COLLECTION", `/collections/extra-${i}`)),
    ];
    render(<SapilChrome>page</SapilChrome>);
    // The phone menu is a modal <dialog> (UAE-G373): its links are read once it is open.
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const links = within(quickLinks()).getAllByRole("link", { hidden: true });
    expect(links.map((l) => l.textContent)).toEqual([
      "For her",
      "Find your mood",
      "Gifts",
      "Sarab EDP",
      "Extra 0",
      "Extra 1",
      "Extra 2",
      "Extra 3",
      `Under ${aed("99")}`,
    ]);
    // from /blog a section link opens the home page at the section
    expect(links[1]).toHaveAttribute("href", "/#mood");
    expect(links[0]).toHaveAttribute("href", "/collections/for-her");
    // the header's collection links are not used when the menu has items
    expect(within(quickLinks()).queryByRole("link", { name: "Sarab", hidden: true })).toBeNull();
  });

  it("falls back to the header's collection links when the Shop-by menu is empty", () => {
    navState.shopByNav = [];
    render(<SapilChrome>page</SapilChrome>);
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(within(quickLinks()).getAllByRole("link", { hidden: true }).map((l) => l.textContent)).toEqual(["Sarab"]);
  });

  it("shows the top bar with both dropdowns and the announcement; the header has no switchers", () => {
    const { container } = render(<SapilChrome>page</SapilChrome>);
    const bar = container.querySelector("[data-sapil-topbar]") as HTMLElement;
    expect(within(bar).getByRole("link", { name: "New: The Scent Society" })).toBeInTheDocument();
    expect(within(bar).getByRole("combobox", { name: "Ship to" })).toBeInTheDocument();
    expect(within(bar).getByRole("combobox", { name: "Language" })).toBeInTheDocument();
    const header = container.querySelector("[data-sapil-header]") as HTMLElement;
    expect(within(header).queryByRole("combobox", { name: /Ship to|Language/ })).toBeNull();
    expect(header.querySelector("[data-sapil-market-menu]")).toBeNull();
  });

  it("keeps the top bar and its dropdowns when the market has no announcement", () => {
    announce.items = [];
    const { container } = render(<SapilChrome>page</SapilChrome>);
    const bar = container.querySelector("[data-sapil-topbar]") as HTMLElement;
    expect(bar).not.toBeNull();
    expect(bar.querySelector("[data-sapil-topbar-message]")?.textContent).toBe("");
    expect(within(bar).getByRole("combobox", { name: "Ship to" })).toBeInTheDocument();
    expect(within(bar).getByRole("combobox", { name: "Language" })).toBeInTheDocument();
    // Phones too: the bar never hides, and with no message it shows the dropdowns.
    expect(bar.className).not.toMatch(/max-760:hidden/);
    const tools = bar.querySelector("[data-sapil-topbar-tools]") as HTMLElement;
    expect(tools.className).not.toMatch(/max-760:hidden/);
  });

  it("on phones a bar with a message shows the message and leaves the dropdowns to the phone menu", () => {
    const { container } = render(<SapilChrome>page</SapilChrome>);
    const bar = container.querySelector("[data-sapil-topbar]") as HTMLElement;
    expect(bar.className).not.toMatch(/max-760:hidden/);
    const tools = bar.querySelector("[data-sapil-topbar-tools]") as HTMLElement;
    expect(tools.className).toMatch(/max-760:hidden/);
  });
  it("on checkout: the slim header below 1024px, the store header from 1024px; no top bar, Shop by row or country prompt (C118, owner 2026-12-11)", () => {
    const { container } = render(<SapilChrome chrome="checkout">page</SapilChrome>);
    const header = container.querySelector('[data-sapil-header="checkout"]') as HTMLElement;
    expect(within(header).getByRole("link", { name: /Back to bag/ })).toHaveAttribute("href", "/cart");
    expect(within(header).getByRole("link", { name: "Sapil home" })).toHaveAttribute("href", "/");
    // The slim header is shown below 1024px only, the store header (menu, search, bag) from 1024px.
    expect(header.parentElement?.className).toContain("min-[1024px]:hidden");
    const store = screen.getByRole("button", { name: "Open menu" }).closest("header")!;
    expect(store.parentElement?.className).toContain("hidden min-[1024px]:contents");
    expect(container.querySelector("[data-sapil-topbar]")).toBeNull();
    expect(screen.queryByRole("navigation", { name: "Shop by" })).toBeNull();
    // the bag stays: checkout's "Bag" step opens it
    expect(screen.getByTestId("bag")).toBeInTheDocument();
    expect(screen.getByText("page")).toBeInTheDocument();
  });
});
