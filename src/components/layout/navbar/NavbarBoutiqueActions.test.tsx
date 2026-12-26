import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NavbarBoutiqueActions } from "./NavbarBoutiqueActions";
import type { NavbarChrome } from "./useNavbarChrome";

vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
vi.mock("@/features/auth/hooks/useSignInLink", () => ({ useSignInLink: () => ({ href: "/login" }) }));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ children, ...link }: React.ComponentProps<"a">) => <a {...link}>{children}</a>,
}));

// Two icons on each side of a phone's logo (owner, 2026-12-26): the account is in the menu there.
describe("NavbarBoutiqueActions", () => {
  it.each([
    ["signed-out", "auth.signIn"],
    ["signed-in", "nav.accountSignedIn"],
  ])("leaves only the account out of a phone's header (%s)", (session, account) => {
    const chrome = { session, itemCount: 0, setCartOpen: vi.fn() } as unknown as NavbarChrome;
    render(<NavbarBoutiqueActions chrome={chrome} />);
    expect(screen.getByRole("link", { name: "account.tab.wishlist" })).not.toHaveClass("max-[767px]:hidden");
    expect(screen.getByRole("link", { name: account })).toHaveClass("max-[767px]:hidden");
    expect(screen.getByRole("button", { name: "nav.cart" })).not.toHaveClass("max-[767px]:hidden");
  });
});
