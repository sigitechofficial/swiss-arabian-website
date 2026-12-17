import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { BUSY_STATUS_ATTRIBUTE, BusyLabel } from "@/components/ui/BusyContent";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/login",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/providers/MarketProvider", () => ({ useMarket: () => ({ marketId: "UAE", catalogContext: { countryCode: "AE" } }) }));

import { LoginPageView } from "./LoginPageView";
import { SapilLoginForm } from "@/brands/sapil/pages/auth/SapilAuthForms";

const pageRegion = () => document.querySelector(`body > [${BUSY_STATUS_ATTRIBUTE}]`);

const withQuery = (node: ReactNode) => <QueryClientProvider client={new QueryClient()}>{node}</QueryClientProvider>;

/**
 * J-UX7: the Swiss Arabian sign-in button reached screen readers without a name, because the busy
 * label kept a live region (role="status") inside the button. Both brands' buttons are found by
 * their name, and no button holds a live region: the busy status is spoken from the page's one
 * region, outside every button.
 */
describe("the sign-in button has its name on both brands (J-UX7)", () => {
  it.each([
    ["Swiss Arabian", () => withQuery(<LoginPageView />)],
    ["Sapil", () => withQuery(<SapilLoginForm />)],
  ])("%s: a button named Sign in, with no live region inside it", (_brand, page) => {
    render(page());
    const button = screen.getByRole("button", { name: "Sign in" });
    expect(button.querySelector('[role="status"], [aria-live]')).toBeNull();
  });

  it("a busy button keeps its name and says its status from outside the button", () => {
    const { rerender } = render(
      <button type="submit">
        <BusyLabel busy={false} status="Signing in">
          Sign in
        </BusyLabel>
      </button>,
    );
    const region = pageRegion();
    expect(region).toHaveAttribute("role", "status");
    expect(region).toBeEmptyDOMElement();

    act(() => {
      rerender(
        <button type="submit">
          <BusyLabel busy status="Signing in">
            Sign in
          </BusyLabel>
        </button>,
      );
    });
    const button = screen.getByRole("button", { name: "Sign in" });
    expect(button.querySelector('[role="status"], [aria-live]')).toBeNull();
    expect(button.contains(region)).toBe(false);
    expect(region).toHaveTextContent("Signing in");
  });

  it("the page keeps no busy region once no busy button is left", () => {
    const { unmount } = render(
      <button type="submit">
        <BusyLabel busy={false} status="Signing in">
          Sign in
        </BusyLabel>
      </button>,
    );
    expect(pageRegion()).not.toBeNull();
    unmount();
    expect(pageRegion()).toBeNull();
  });

  it("a busy button inside a modal dialog speaks from that dialog, not from the inert page behind it", () => {
    const tree = (busy: boolean) => (
      <dialog open aria-label="Your bag">
        <button type="button">
          <BusyLabel busy={busy} status="Updating bag">
            Checkout
          </BusyLabel>
        </button>
      </dialog>
    );
    const { rerender } = render(tree(false));
    act(() => rerender(tree(true)));
    const dialog = screen.getByRole("dialog", { name: "Your bag" });
    const region = dialog.querySelector(`:scope > [${BUSY_STATUS_ATTRIBUTE}]`);
    expect(region).toHaveAttribute("role", "status");
    expect(region).toHaveTextContent("Updating bag");
    expect(pageRegion()).toBeNull();
    expect(screen.getByRole("button", { name: "Checkout" }).querySelector('[role="status"]')).toBeNull();
  });
});
