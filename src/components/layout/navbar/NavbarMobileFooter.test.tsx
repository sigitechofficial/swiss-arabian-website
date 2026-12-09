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
vi.mock("@/features/auth/hooks/useSignInLink", () => ({
  useSignInLink: () => ({
    href: "/login?returnTo=%2Fproducts",
    onClick: () => undefined,
  }),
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

/** C85: the phone menu had no sign-in, wishlist, tracking, market or language. */
describe("NavbarMobileFooter (C85)", () => {
  it("gives a signed-out shopper sign-in, wishlist and order tracking, and closes the menu on a tap", () => {
    const nav = chrome();
    render(<NavbarMobileFooter chrome={nav} />);
    expect(
      screen.getByText("auth.signIn").closest("a")?.getAttribute("href"),
    ).toBe("/login?returnTo=%2Fproducts");
    expect(
      screen
        .getByText("account.tab.wishlist")
        .closest("a")
        ?.getAttribute("href"),
    ).toBe("/account/wishlist");
    fireEvent.click(screen.getByText("track.title"));
    expect(nav.setMobileOpen).toHaveBeenCalledWith(false);
  });

  it("links a signed-in shopper to the account", () => {
    render(<NavbarMobileFooter chrome={chrome({ isAuthenticated: true })} />);
    expect(
      screen
        .getByText("pages.title.account")
        .closest("a")
        ?.getAttribute("href"),
    ).toBe("/account");
    expect(screen.queryByText("auth.signIn")).toBeNull();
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
