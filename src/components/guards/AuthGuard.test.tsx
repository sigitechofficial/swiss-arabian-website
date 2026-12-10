import { render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/useAuthStore";

const replace = vi.hoisted(() => vi.fn());
const stored = vi.hoisted(() => ({ session: false }));
vi.mock("@/lib/auth/token", () => ({ hasStoredSession: () => stored.session }));
vi.mock("@/lib/i18n/useLocaleRouter", () => ({ useLocaleRouter: () => ({ replace }) }));
vi.mock("next/navigation", () => ({ usePathname: () => "/account/profile" }));

import { AuthGuard } from "./AuthGuard";

describe("AuthGuard", () => {
  beforeEach(() => {
    replace.mockReset();
    stored.session = false;
    window.history.replaceState(null, "", "/account/profile?tab=x#communication-preferences");
  });

  it("sends a signed-out shopper to sign in, then back to the same page, query and section", async () => {
    useAuthStore.setState({ bootstrapped: true, isAuthenticated: false });
    render(
      <AuthGuard requireAuth>
        <span>account</span>
      </AuthGuard>,
    );
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(
        `/login?returnTo=${encodeURIComponent("/account/profile?tab=x#communication-preferences")}`,
      ),
    );
  });

  it("a signed-in shopper stays", () => {
    useAuthStore.setState({ bootstrapped: true, isAuthenticated: true });
    render(
      <AuthGuard requireAuth>
        <span>account</span>
      </AuthGuard>,
    );
    expect(replace).not.toHaveBeenCalled();
  });

  it("with a stored session, draws the page while the session is checked (UAE-G913)", () => {
    stored.session = true;
    useAuthStore.setState({ bootstrapped: false, isAuthenticated: false });
    const { getByText, queryByText } = render(
      <AuthGuard requireAuth checking={<span>checking</span>}>
        <span>account</span>
      </AuthGuard>,
    );
    expect(getByText("account")).toBeTruthy();
    expect(queryByText("checking")).toBeNull();
  });

  it("without one, shows the check, then sends a refused session to sign in", async () => {
    useAuthStore.setState({ bootstrapped: false, isAuthenticated: false });
    const view = render(
      <AuthGuard requireAuth checking={<span>checking</span>}>
        <span>account</span>
      </AuthGuard>,
    );
    expect(view.getByText("checking")).toBeTruthy();
    useAuthStore.setState({ bootstrapped: true, isAuthenticated: false });
    await waitFor(() => expect(replace).toHaveBeenCalled());
  });
});
