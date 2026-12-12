import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ChromeNavItem } from "@/features/home/constants/chromeNav";
import { useAuthStore } from "@/stores/useAuthStore";
import { NavbarMobile, menuLinkCase } from "./NavbarMobile";
import type { NavbarChrome } from "./useNavbarChrome";

vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string, values?: Record<string, string>) => (values?.name ? `${key}:${values.name}` : key),
}));
vi.mock("@/features/auth/hooks/useSignInLink", () => ({
  useSignInLink: () => ({ href: "/login?returnTo=%2F", onClick: () => undefined }),
}));
vi.mock("./NavbarMobileFooter", () => ({ NavbarMobileFooter: () => null }));
vi.mock("../useMenuShowcase", () => ({ useMenuShowcase: () => ({ products: [], waiting: false }) }));
vi.mock("@/components/ui/SideSheet", () => ({
  SideSheet: ({ open, children }: { open: boolean; children: React.ReactNode }) => (open ? <div>{children}</div> : null),
}));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children, onClick, className }: React.ComponentProps<"a">) => (
    <a href={href} onClick={onClick} className={className}>
      {children}
    </a>
  ),
}));

const items: ChromeNavItem[] = [
  {
    type: "mega",
    id: "perfumes",
    label: "PERFUMES",
    href: "/collections/perfumes",
    groups: [{ heading: "TYPE", links: [{ label: "SHAGHAF OUD", href: "/products/shaghaf-oud" }] }],
  } as unknown as ChromeNavItem,
  { type: "link", label: "SALE", href: "/collections/sale" },
];

function chrome(overrides: Partial<NavbarChrome> = {}): NavbarChrome {
  return {
    mobileOpen: true,
    setMobileOpen: vi.fn(),
    mobileGroup: null,
    setMobileGroup: vi.fn(),
    setSearchOpen: vi.fn(),
    isAuthenticated: false,
    session: "signed-out",
    ...overrides,
  } as unknown as NavbarChrome;
}

// The owner, 2026-12-11: search and the account at the top, a
// category opens its own panel, "Discover", and labels in normal case inside a panel.
describe("NavbarMobile", () => {
  it("offers sign in and create an account to a signed-out shopper", () => {
    render(<NavbarMobile chrome={chrome()} items={items} />);
    expect(screen.getByText("auth.signIn").closest("a")?.getAttribute("href")).toBe("/login?returnTo=%2F");
    expect(screen.getByText("auth.createAccount").closest("a")?.getAttribute("href")).toBe("/register");
  });

  it("greets a signed-in shopper and links the orders", () => {
    useAuthStore.setState({ user: { firstName: "Noor" } as never });
    render(<NavbarMobile chrome={chrome({ isAuthenticated: true, session: "signed-in" })} items={items} />);
    expect(screen.getByText("nav.hello:Noor").closest("a")?.getAttribute("href")).toBe("/account");
    expect(screen.getByText("nav.myOrders").closest("a")?.getAttribute("href")).toBe("/account/orders");
  });

  it("draws both account rows until the session is known; the page's signed-in mark picks one (no flash)", () => {
    render(<NavbarMobile chrome={chrome({ session: null })} items={items} />);
    const signedOut = screen.getByText("auth.signIn").closest("[data-session-view]");
    const signedIn = screen.getByText("nav.myOrders").closest("[data-session-view]");
    expect(signedOut?.getAttribute("data-session-view")).toBe("signed-out");
    expect(signedOut?.className).toContain("signed-in:hidden");
    expect(signedIn?.getAttribute("data-session-view")).toBe("signed-in");
    expect(signedIn?.className).toContain("hidden signed-in:contents");
  });

  it("opens the search screen from the menu's search field", () => {
    const nav = chrome();
    render(<NavbarMobile chrome={nav} items={items} />);
    fireEvent.click(screen.getByText("search.overlay.placeholder"));
    expect(nav.setMobileOpen).toHaveBeenCalledWith(false);
    expect(nav.setSearchOpen).toHaveBeenCalledWith(true);
  });

  it("opens a category in its own panel, its links in normal case", () => {
    const nav = chrome();
    const { rerender } = render(<NavbarMobile chrome={nav} items={items} />);
    fireEvent.click(screen.getByText("PERFUMES"));
    expect(nav.setMobileGroup).toHaveBeenCalledWith("perfumes");
    rerender(<NavbarMobile chrome={chrome({ mobileGroup: "perfumes" })} items={items} />);
    expect(screen.getByText("Shaghaf Oud").closest("a")?.getAttribute("href")).toBe("/products/shaghaf-oud");
    expect(document.querySelector("[data-panel]")?.getAttribute("data-panel")).toBe("open");
  });

  it("keeps labels typed with lower case, and Arabic, as typed", () => {
    expect(menuLinkCase("ROSE 01")).toBe("Rose 01");
    expect(menuLinkCase("Oud & Raspberry")).toBe("Oud & Raspberry");
    expect(menuLinkCase("شغف عود")).toBe("شغف عود");
  });
});
