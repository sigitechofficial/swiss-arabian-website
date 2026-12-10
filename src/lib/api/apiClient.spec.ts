import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearTokens,
  getAccessToken,
  hasStoredSession,
  resetSessionForTests,
  setSignedIn,
} from "@/lib/auth/token";
import { sessionCookieNamesForHost } from "@/lib/auth/sessionCookies";
import { apiGet, apiPost, resetSessionRestoreForTests, shopperGet } from "./apiClient";
import { CLIENT_ERROR_CODES } from "./apiError";
import { getVisitorId, setTrackingConsent } from "@/lib/analytics/tracker";

describe("api client storefront host", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sends the browser host", async () => {
    const original = window.location;
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...original, host: "shop.example:3000" },
    });
    const calls: Array<[string, RequestInit | undefined]> = [];
    const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
      calls.push([String(input), init]);
      return new Response(JSON.stringify({ success: true, data: { ok: true } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    await apiGet("/storefront/markets");

    const headers = new Headers(calls[0]?.[1]?.headers);
    expect(headers.get("x-storefront-host")).toBe("shop.example:3000");
    Object.defineProperty(window, "location", { configurable: true, value: original });
  });
});

describe("api client session refresh", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    clearTokens();
    resetSessionForTests();
    localStorage.clear();
  });

  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

  /** The API refuses the access token "old" (and none); the refresh answers `refresh`. */
  function stubFetch(refresh: () => Response | Promise<Response>) {
    const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
      if (String(input).endsWith("/storefront/auth/refresh")) return refresh();
      const bearer = new Headers(init?.headers).get("authorization");
      const authorised = Boolean(bearer) && bearer !== "Bearer old";
      return authorised
        ? json(200, { success: true, data: { id: "c1" } })
        : json(401, { success: false, error: { code: "UNAUTHORIZED", message: "Unauthorized" } });
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  /** The website's server set the session cookie on sign-in; its readable companion says so. */
  function signedInEarlier(access: string | null) {
    document.cookie = `${sessionCookieNamesForHost(window.location.host).signedIn}=1; path=/`;
    if (access) setSignedIn(access);
  }

  it("refreshes through the website's cookie route and retries once", async () => {
    signedInEarlier("old");
    const fetchMock = stubFetch(() => json(200, { success: true, data: { token: { accessToken: "new" } } }));
    await expect(apiGet("/storefront/customer/me")).resolves.toEqual({ id: "c1" });
    expect(getAccessToken()).toBe("new");
    const refreshCall = fetchMock.mock.calls.find(([url]) => String(url).endsWith("/storefront/auth/refresh"));
    const init = refreshCall?.[1] as RequestInit | undefined;
    // Same-origin, with the cookie; the page has no refresh token to send (UAE-G369).
    expect(String(refreshCall?.[0])).toBe("/storefront/auth/refresh");
    expect(init?.credentials).toBe("same-origin");
    expect(JSON.parse(String(init?.body))).toEqual({});
    expect(new Headers(init?.headers).get("content-type")).toBe("application/json");
  });

  it("never writes a token to localStorage or sessionStorage", async () => {
    signedInEarlier("old");
    stubFetch(() => json(200, { success: true, data: { token: { accessToken: "new" } } }));
    await apiGet("/storefront/customer/me");
    const stored = [
      ...Object.keys(localStorage).map((key) => localStorage.getItem(key) ?? ""),
      ...Object.keys(sessionStorage).map((key) => sessionStorage.getItem(key) ?? ""),
    ];
    expect(stored.some((value) => value.includes("old") || value.includes("new"))).toBe(false);
  });

  it("moves a session an older website kept in localStorage, once, then deletes it", async () => {
    localStorage.setItem("sa_store_refresh_token", "legacy-refresh");
    localStorage.setItem("sa_store_access_token", "legacy-access");
    const fetchMock = stubFetch(() => json(200, { success: true, data: { token: { accessToken: "new" } } }));
    await expect(apiGet("/storefront/customer/me")).resolves.toEqual({ id: "c1" });
    const refreshCalls = fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/storefront/auth/refresh"));
    expect(refreshCalls).toHaveLength(1);
    expect(JSON.parse(String((refreshCalls[0]?.[1] as RequestInit).body))).toEqual({ refreshToken: "legacy-refresh" });
    expect(localStorage.getItem("sa_store_refresh_token")).toBeNull();
    expect(localStorage.getItem("sa_store_access_token")).toBeNull();
  });

  it("a guest (no session cookie) is not refreshed", async () => {
    const fetchMock = stubFetch(() => json(200, { success: true, data: { token: { accessToken: "new" } } }));
    await expect(apiGet("/storefront/customer/me")).rejects.toMatchObject({ status: 401 });
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/storefront/auth/refresh"))).toBe(false);
  });

  it("a refused refresh ends the session", async () => {
    signedInEarlier("old");
    stubFetch(() => json(401, { success: false }));
    await expect(apiGet("/storefront/customer/me")).rejects.toMatchObject({ status: 401 });
    expect(getAccessToken()).toBeNull();
    expect(hasStoredSession()).toBe(false);
  });

  it.each([
    ["a server error", () => json(502, { success: false })],
    ["a dropped connection", () => Promise.reject(new TypeError("Failed to fetch"))],
  ])("%s during refresh keeps the session", async (_label, refresh) => {
    signedInEarlier("old");
    stubFetch(refresh as () => Promise<Response>);
    await expect(apiGet("/storefront/customer/me")).rejects.toMatchObject({ status: 503 });
    expect(getAccessToken()).toBe("old");
    expect(hasStoredSession()).toBe(true);
  });

  it("uses a token another tab refreshed while this one waited, without a second refresh", async () => {
    signedInEarlier("old");
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    // Another tab holds the refresh lock and refreshes; this tab waits for it.
    const locks = {
      request: async (_name: string, work: () => Promise<unknown>) => {
        await held;
        return work();
      },
    };
    vi.stubGlobal("navigator", { ...navigator, locks });
    const fetchMock = stubFetch(() => json(200, { success: true, data: { token: { accessToken: "mine" } } }));
    const pending = apiGet("/storefront/customer/me");
    await new Promise((resolve) => setTimeout(resolve, 0));
    const other = new BroadcastChannel("sa-storefront-session");
    other.postMessage({ type: "token", accessToken: "from-other-tab" });
    await new Promise((resolve) => setTimeout(resolve, 20));
    release();
    await expect(pending).resolves.toEqual({ id: "c1" });
    other.close();
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/storefront/auth/refresh"))).toBe(false);
    expect(getAccessToken()).toBe("from-other-tab");
  });
});

describe("api client: the API can't be reached (U107)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each([
    ["the site's proxy answers with its HTML error page", () => new Response("<html>Internal Server Error</html>", { status: 500 })],
    ["a gateway answers with nothing", () => new Response(null, { status: 502 })],
  ])("%s: reported as the shop unreachable, not a generic error", async (_label, answer) => {
    vi.stubGlobal("fetch", vi.fn(async () => answer()));
    await expect(apiPost("/storefront/auth/login", { identifier: "a@b.test", password: "x" })).rejects.toMatchObject({
      code: CLIENT_ERROR_CODES.unreachable,
    });
  });

  it("a non-JSON answer that isn't a server error stays an unexpected response", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>Not here</html>", { status: 404 })));
    await expect(apiGet("/storefront/site")).rejects.toMatchObject({ code: CLIENT_ERROR_CODES.unexpectedResponse });
  });
});

describe("api client behaviour ids", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  async function headersOf(): Promise<Headers> {
    const calls: Array<RequestInit | undefined> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: string, init?: RequestInit) => {
        calls.push(init);
        return new Response(JSON.stringify({ success: true, data: {} }), { status: 200 });
      }),
    );
    await apiGet("/storefront/catalog/search?q=oud");
    return new Headers(calls[0]?.headers);
  }

  it("sends the tracker's ids once the shopper allowed analytics", async () => {
    setTrackingConsent("granted");
    const headers = await headersOf();
    expect(headers.get("x-behavior-visitor")).toBe(getVisitorId());
    expect(headers.get("x-behavior-session")).toMatch(/^[0-9a-f-]{36}$/);
    expect(headers.get("x-behavior-consent")).toBe("GRANTED");
  });

  it("sends none without analytics consent", async () => {
    setTrackingConsent("denied");
    const headers = await headersOf();
    expect(headers.has("x-behavior-visitor")).toBe(false);
    expect(headers.has("x-behavior-session")).toBe(false);
  });
});

describe("shopper calls on a new page (UAE-G911)", () => {
  beforeEach(() => resetSessionRestoreForTests());
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    clearTokens();
    resetSessionForTests();
    resetSessionRestoreForTests();
    localStorage.clear();
  });

  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

  /** Records every call; the refresh route answers `refresh`, the order answers 200 for a bearer, 403 for a guest. */
  function stubApi(refresh: () => Promise<Response>) {
    const calls: Array<{ url: string; bearer: string | null }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/storefront/auth/refresh")) return refresh();
        const bearer = new Headers(init?.headers).get("authorization");
        calls.push({ url, bearer });
        return bearer
          ? json(200, { success: true, data: { id: "o1" } })
          : json(403, { success: false, error: { code: "STOREFRONT_ACCESS_DENIED" } });
      }),
    );
    return calls;
  }

  it("waits for the stored session's restore and sends the customer's bearer, no guest token", async () => {
    document.cookie = `${sessionCookieNamesForHost(window.location.host).signedIn}=1; path=/`;
    let answer!: () => void;
    const refreshed = new Promise<void>((resolve) => (answer = resolve));
    const calls = stubApi(async () => {
      await refreshed;
      return json(200, { success: true, data: { token: { accessToken: "restored" } } });
    });
    // The page asks for the order before the session restore answered (the token is not here yet).
    expect(getAccessToken()).toBeNull();
    const order = shopperGet("/storefront/orders/o1?zoneCode=KWT");
    answer();
    await expect(order).resolves.toEqual({ id: "o1" });
    expect(calls).toHaveLength(1);
    expect(calls[0]!.bearer).toBe("Bearer restored");
    expect(calls[0]!.url).not.toContain("guestToken");
  });

  it("sends a shopper without a session as the guest, at once", async () => {
    const refresh = vi.fn(async () => json(200, {}));
    const calls = stubApi(refresh);
    await expect(shopperGet("/storefront/cart?zoneCode=KWT")).rejects.toBeTruthy();
    expect(refresh).not.toHaveBeenCalled();
    expect(calls[0]!.bearer).toBeNull();
    expect(calls[0]!.url).toMatch(/^\/storefront\/cart\?zoneCode=KWT&guestToken=[0-9a-f-]{36}$/);
  });

  it("adds no guest token to a call that is not a shopper call", async () => {
    const calls = stubApi(async () => json(200, {}));
    await apiGet("/storefront/orders/o1").catch(() => undefined);
    expect(calls[0]!.url).toBe("/storefront/orders/o1");
  });

  it("retries a 403 once as the customer when it went out without the session the browser holds", async () => {
    document.cookie = `${sessionCookieNamesForHost(window.location.host).signedIn}=1; path=/`;
    // The page's restore did not reach the server (the call goes without a token), the next refresh does.
    let refreshes = 0;
    const calls = stubApi(async () => {
      refreshes += 1;
      return refreshes === 1 ? json(503, {}) : json(200, { success: true, data: { token: { accessToken: "restored" } } });
    });
    await expect(shopperGet("/storefront/orders/o1")).resolves.toEqual({ id: "o1" });
    expect(calls.map((call) => call.bearer)).toEqual([null, "Bearer restored"]);
    expect(refreshes).toBe(2);
  });
});
