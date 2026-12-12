import { act, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";
import { clearTokens, getAccessToken, hasStoredSession, resetSessionForTests, setSignedIn } from "@/lib/auth/token";
import { sessionCookieNamesForHost } from "@/lib/auth/sessionCookies";
import { useAuthStore } from "@/stores/useAuthStore";

const h = vi.hoisted(() => ({ me: vi.fn(), refresh: vi.fn(), apply: vi.fn() }));
vi.mock("@/features/auth/api/auth.service", () => ({ fetchCustomerMe: h.me }));
vi.mock("@/lib/api/apiClient", () => ({ refreshAccessToken: h.refresh }));
vi.mock("@/features/auth/lib/applyAuthSession", () => ({
  applyCustomerProfile: (profile: { id: string }) => {
    h.apply(profile);
    useAuthStore.getState().setUser(profile as never);
  },
}));

import { AuthSessionProvider } from "./AuthSessionProvider";

function boot() {
  render(
    <AuthSessionProvider>
      <span />
    </AuthSessionProvider>,
  );
}

const signedInCookie = () => sessionCookieNamesForHost(window.location.host).signedIn;

/** The website's server set the session cookie (and its readable companion) on an earlier page. */
function sessionCookieFromEarlierPage() {
  document.cookie = `${signedInCookie()}=1; path=/`;
}

describe("AuthSessionProvider", () => {
  beforeEach(() => {
    vi.useRealTimers();
    clearTokens();
    resetSessionForTests();
    localStorage.clear();
    h.me.mockReset();
    h.refresh.mockReset();
    h.apply.mockReset();
    useAuthStore.setState({ bootstrapped: false, user: null, isAuthenticated: false });
    document.documentElement.removeAttribute("data-session");
  });

  it("a visitor with no session is a guest at once", async () => {
    boot();
    await waitFor(() => expect(useAuthStore.getState().bootstrapped).toBe(true));
    expect(h.me).not.toHaveBeenCalled();
    expect(h.refresh).not.toHaveBeenCalled();
  });

  it("a new page restores the session from the cookie: one refresh, then the profile", async () => {
    sessionCookieFromEarlierPage();
    h.refresh.mockImplementation(async () => {
      setSignedIn("access-from-cookie");
      return "refreshed";
    });
    h.me.mockResolvedValue({ id: "c1" });
    boot();
    await waitFor(() => expect(useAuthStore.getState().bootstrapped).toBe(true));
    expect(h.refresh).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().user).toMatchObject({ id: "c1" });
  });

  it("moves a session an older website kept in localStorage (one refresh)", async () => {
    localStorage.setItem("sa_store_refresh_token", "legacy-refresh");
    h.refresh.mockResolvedValue("refreshed");
    h.me.mockResolvedValue({ id: "c1" });
    boot();
    await waitFor(() => expect(useAuthStore.getState().bootstrapped).toBe(true));
    expect(h.refresh).toHaveBeenCalledTimes(1);
  });

  it("drops the session when the server refuses it", async () => {
    sessionCookieFromEarlierPage();
    setSignedIn("access");
    h.me.mockRejectedValue(new ApiClientError(401, "Your session has expired."));
    boot();
    await waitFor(() => expect(useAuthStore.getState().bootstrapped).toBe(true));
    expect(getAccessToken()).toBeNull();
    expect(hasStoredSession()).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("drops the session when the refresh is refused", async () => {
    sessionCookieFromEarlierPage();
    h.refresh.mockResolvedValue("rejected");
    boot();
    await waitFor(() => expect(useAuthStore.getState().bootstrapped).toBe(true));
    expect(hasStoredSession()).toBe(false);
    expect(h.me).not.toHaveBeenCalled();
  });

  it("a server blip is retried, and never signs the shopper out", async () => {
    setSignedIn("access");
    h.me
      .mockRejectedValueOnce(new ApiClientError(500, "Internal server error"))
      .mockResolvedValueOnce({ id: "c1" });
    boot();
    await waitFor(() => expect(useAuthStore.getState().bootstrapped).toBe(true), { timeout: 3000 });
    expect(h.me).toHaveBeenCalledTimes(2);
    expect(useAuthStore.getState().user).toMatchObject({ id: "c1" });
  });

  it("when the server stays unreachable, keeps the session for the next page", async () => {
    sessionCookieFromEarlierPage();
    setSignedIn("access");
    h.me.mockRejectedValue(new TypeError("Failed to fetch"));
    boot();
    await waitFor(() => expect(useAuthStore.getState().bootstrapped).toBe(true), { timeout: 5000 });
    expect(h.me).toHaveBeenCalledTimes(3);
    expect(getAccessToken()).toBe("access");
    expect(hasStoredSession()).toBe(true);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("follows a sign-out in another tab", async () => {
    setSignedIn("access");
    h.me.mockResolvedValue({ id: "c1" });
    boot();
    await waitFor(() => expect(useAuthStore.getState().user).toMatchObject({ id: "c1" }));
    const other = new BroadcastChannel("sa-storefront-session");
    act(() => other.postMessage({ type: "signed-out" }));
    await waitFor(() => expect(useAuthStore.getState().user).toBeNull());
    expect(getAccessToken()).toBeNull();
    other.close();
  });

  // The header's signed-in mark (src/lib/auth/sessionHint.ts): the head script sets it from the
  // cookie before paint; once the session is known, it follows the store.
  const mark = () => document.documentElement.getAttribute("data-session");

  it("keeps the first paint's mark while the session is restored, and keeps it once restored", async () => {
    sessionCookieFromEarlierPage();
    document.documentElement.setAttribute("data-session", "signed-in");
    let finish: (value: string) => void = () => undefined;
    h.refresh.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = (value) => {
            setSignedIn("access-from-cookie");
            resolve(value);
          };
        }),
    );
    h.me.mockResolvedValue({ id: "c1" });
    boot();
    expect(mark()).toBe("signed-in");
    act(() => finish("refreshed"));
    await waitFor(() => expect(useAuthStore.getState().bootstrapped).toBe(true));
    expect(mark()).toBe("signed-in");
  });

  it("drops the mark when the server refuses the session", async () => {
    sessionCookieFromEarlierPage();
    document.documentElement.setAttribute("data-session", "signed-in");
    h.refresh.mockResolvedValue("rejected");
    boot();
    await waitFor(() => expect(useAuthStore.getState().bootstrapped).toBe(true));
    expect(mark()).toBeNull();
  });

  it("drops the mark on a sign-out in another tab, with no reload", async () => {
    setSignedIn("access");
    h.me.mockResolvedValue({ id: "c1" });
    boot();
    await waitFor(() => expect(mark()).toBe("signed-in"));
    const other = new BroadcastChannel("sa-storefront-session");
    act(() => other.postMessage({ type: "signed-out" }));
    await waitFor(() => expect(mark()).toBeNull());
    other.close();
  });
});
