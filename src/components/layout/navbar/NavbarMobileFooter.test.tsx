import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NavbarMobileFooter } from "./NavbarMobileFooter";
import type { NavbarChrome } from "./useNavbarChrome";

vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string) => key,
}));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({
  useLocaleConfig: () => ({}),
}));
vi.mock("@/features/markets/utils/marketLanguageOptions", () => ({
  configuredLanguageOptions: () => [],
}));
// The market publishes a shipping and a refund page, no exchange page.
vi.mock("@/features/site-pages/hooks/usePolicyLinks", () => ({
  usePolicyLinks: () => ({ SHIPPING: "/pages/shipping", REFUND: "/pages/returns", PRIVACY: "/pages/privacy" }),
}));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({
    href,
    children,
    onClick,
    className,
  }: React.ComponentProps<"a">) => (
    <a href={href} onClick={onClick} className={className}>
      {children}
    </a>
  ),
}));

function chrome(overrides: Partial<NavbarChrome> = {}): NavbarChrome {
  return {
    isAuthenticated: false,
    session: "signed-out",
    setMobileOpen: vi.fn(),
    regionOptions: [
      { id: "ae", label: "UAE" },
      { id: "sa", label: "KSA" },
    ],
    regionId: "ae",
    setMarketId: vi.fn(),
    languageOptions: [
      { id: "en", label: "English" },
      { id: "ar", label: "العربية" },
    ],
    languageId: "en",
    setLanguageId: vi.fn(),
    ...overrides,
  } as unknown as NavbarChrome;
}

/**
 * C85: the phone menu had no wishlist, tracking, market or language. Since 2026-12-11 the account
 * is at the top of the menu (NavbarMobile.test) and this block holds the rest, each row with its
 * icon at the end (the owner, 2026-12-11).
 */
describe("NavbarMobileFooter (C85)", () => {
  it("gives the wishlist, order tracking and help, and closes the menu on a tap", () => {
    const nav = chrome();
    render(<NavbarMobileFooter chrome={nav} />);
    expect(screen.getByText("account.tab.wishlist").closest("a")?.getAttribute("href")).toBe("/account/wishlist");
    expect(screen.queryByText("auth.signIn")).toBeNull();
    fireEvent.click(screen.getByText("track.title"));
    expect(nav.setMobileOpen).toHaveBeenCalledWith(false);
  });

  it("lists tracking, help and the policy pages the market publishes, in that order (UAE-G848)", () => {
    const { container } = render(<NavbarMobileFooter chrome={chrome()} />);
    const links = [...container.querySelectorAll("a")].map((a) => [a.textContent, a.getAttribute("href")]);
    expect(links).toEqual([
      ["account.tab.wishlist", "/account/wishlist"],
      ["track.title", "/track"],
      ["nav.help", "/contact"],
      ["checkout.frame.policy.SHIPPING", "/pages/shipping"],
      ["checkout.frame.policy.REFUND", "/pages/returns"],
    ]);
  });

  it("switches market and language from the menu", () => {
    const nav = chrome();
    render(<NavbarMobileFooter chrome={nav} />);
    fireEvent.change(screen.getByLabelText("shipTo"), {
      target: { value: "sa" },
    });
    expect(nav.setMarketId).toHaveBeenCalledWith("sa");
    fireEvent.change(screen.getByLabelText("language"), {
      target: { value: "ar" },
    });
    expect(nav.setLanguageId).toHaveBeenCalledWith("ar");
  });
});
