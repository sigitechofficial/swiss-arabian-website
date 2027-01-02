// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import {
  sessionCookieNamesForHost,
  REFRESH_COOKIE_PATH,
} from "../sessionCookies";
import { forwardStorefrontAuth } from "./storefrontAuthForward";

const HOST = "uae.swissarabian.com";
const names = sessionCookieNamesForHost(HOST);

type Call = { url: string; init: RequestInit };

function backend(answer: (call: Call) => Response | Promise<Response>) {
  const calls: Call[] = [];
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const call = { url: String(input), init: init ?? {} };
      calls.push(call);
      return answer(call);
    },
  );
  return { calls, fetch: fetchMock as unknown as typeof fetch };
}

const json = (
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });

const session = (access: string, refresh: string) => ({
  success: true,
  data: {
    token: {
      accessToken: access,
      tokenType: "Bearer",
      expiresIn: 900,
      sessionId: "s1",
      refreshToken: refresh,
      refreshExpiresIn: 2592000,
    },
    customer: { id: "c1" },
  },
});

function pageRequest(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    cookie?: string;
    headers?: Record<string, string>;
  } = {},
): Request {
  const headers: Record<string, string> = {
    host: HOST,
    "content-type": "application/json",
    "sec-fetch-site": "same-origin",
    "x-storefront-host": HOST,
    "x-forwarded-for": "203.0.113.7",
    ...(options.cookie ? { cookie: options.cookie } : {}),
    ...options.headers,
  };
  return new Request(`https://${HOST}/storefront/auth/${path}`, {
    method: options.method ?? "POST",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
}

function setCookies(response: Response): string[] {
  return response.headers.getSetCookie();
}

function cookieNamed(response: Response, name: string): string | undefined {
  return setCookies(response).find((cookie) => cookie.startsWith(`${name}=`));
}

const deps = (fetchImpl: typeof fetch) => ({
  fetch: fetchImpl,
  backend: "http://api.test",
  secure: true,
});

describe("website sign-in routes: the refresh token lives in an httpOnly cookie (UAE-G369)", () => {
  it("takes the refresh token out of a sign-in answer and puts it in the cookie", async () => {
    const api = backend(() => json(200, session("access-1", "refresh-1")));
    const response = await forwardStorefrontAuth(
      pageRequest("login", { body: { identifier: "a@b.test", password: "x" } }),
      ["login"],
      deps(api.fetch),
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      data: { token: Record<string, unknown> };
    };
    expect(body.data.token.accessToken).toBe("access-1");
    expect(body.data.token).not.toHaveProperty("refreshToken");

    const refresh = cookieNamed(response, names.refresh);
    expect(refresh).toContain("refresh-1");
    expect(refresh).toMatch(/HttpOnly/i);
    expect(refresh).toMatch(/Secure/i);
    expect(refresh).toMatch(/SameSite=lax/i);
    expect(refresh).toContain(`Path=${REFRESH_COOKIE_PATH}`);
    expect(refresh).toContain("Max-Age=2592000");
    expect(refresh).not.toMatch(/Domain=/i);
    const signedIn = cookieNamed(response, names.signedIn);
    expect(signedIn).toContain(`${names.signedIn}=1`);
    expect(signedIn).not.toMatch(/HttpOnly/i);
    expect(signedIn).toContain("Path=/");
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("passes the call on unchanged: same body, headers, address; never the session cookie", async () => {
    const api = backend(() =>
      json(200, { success: true, data: { status: "VERIFICATION_REQUIRED" } }),
    );
    const response = await forwardStorefrontAuth(
      pageRequest("register?x=1", {
        body: { email: "a@b.test" },
        cookie: `${names.refresh}=secret-refresh; ${names.signedIn}=1; sa_zone=URD1`,
      }),
      ["register"],
      deps(api.fetch),
    );
    expect(response.status).toBe(200);
    expect(setCookies(response)).toEqual([]);
    const [call] = api.calls;
    expect(call?.url).toBe("http://api.test/storefront/auth/register?x=1");
    expect(JSON.parse(String(call?.init.body))).toEqual({ email: "a@b.test" });
    const sent = new Headers(call?.init.headers);
    expect(sent.get("x-storefront-host")).toBe(HOST);
    expect(sent.get("x-forwarded-for")).toBe("203.0.113.7");
    expect(sent.get("x-forwarded-host")).toBe(HOST);
    expect(sent.get("cookie")).toBe("sa_zone=URD1");
  });

  it("names the shopper to the backend, so that sign-ins are counted per shopper (UAE-G1658)", async () => {
    vi.stubEnv("SITE_REVALIDATE_SECRET", "a-shared-secret-of-at-least-32-characters");
    try {
      const api = backend(() => json(200, { success: true, data: {} }));
      await forwardStorefrontAuth(pageRequest("login", { body: {} }), ["login"], deps(api.fetch));
      expect(new Headers(api.calls[0]?.init.headers).get("x-visitor-address")).toMatch(
        /^v1;\d+;203\.0\.113\.7;[0-9a-f]{64}$/,
      );
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("refresh sends the backend the cookie's token and rotates the cookie", async () => {
    const api = backend(() => json(200, session("access-2", "refresh-2")));
    const response = await forwardStorefrontAuth(
      pageRequest("refresh", {
        body: {},
        cookie: `${names.refresh}=refresh-1`,
      }),
      ["refresh"],
      deps(api.fetch),
    );
    expect(JSON.parse(String(api.calls[0]?.init.body))).toEqual({
      refreshToken: "refresh-1",
    });
    expect(new Headers(api.calls[0]?.init.headers).get("cookie")).toBeNull();
    const body = (await response.json()) as {
      data: { token: Record<string, unknown> };
    };
    expect(body.data.token).toEqual(
      expect.objectContaining({ accessToken: "access-2" }),
    );
    expect(body.data.token).not.toHaveProperty("refreshToken");
    expect(cookieNamed(response, names.refresh)).toContain("refresh-2");
  });

  it("refresh without the cookie takes a token from an older website version once (the move)", async () => {
    const api = backend(() => json(200, session("access-2", "refresh-2")));
    const response = await forwardStorefrontAuth(
      pageRequest("refresh", { body: { refreshToken: "legacy" } }),
      ["refresh"],
      deps(api.fetch),
    );
    expect(JSON.parse(String(api.calls[0]?.init.body))).toEqual({
      refreshToken: "legacy",
    });
    expect(cookieNamed(response, names.refresh)).toContain("refresh-2");
  });

  it("the cookie wins over a token in the body", async () => {
    const api = backend(() => json(200, session("access-2", "refresh-2")));
    await forwardStorefrontAuth(
      pageRequest("refresh", {
        body: { refreshToken: "planted" },
        cookie: `${names.refresh}=refresh-1`,
      }),
      ["refresh"],
      deps(api.fetch),
    );
    expect(JSON.parse(String(api.calls[0]?.init.body))).toEqual({
      refreshToken: "refresh-1",
    });
  });

  it("refresh without any session is refused here (401) and clears the cookies", async () => {
    const api = backend(() => json(200, {}));
    const response = await forwardStorefrontAuth(
      pageRequest("refresh", { body: {} }),
      ["refresh"],
      deps(api.fetch),
    );
    expect(response.status).toBe(401);
    expect(api.calls).toHaveLength(0);
    expect(cookieNamed(response, names.refresh)).toContain("Max-Age=0");
    expect(cookieNamed(response, names.signedIn)).toContain("Max-Age=0");
  });

  it("a refused refresh clears the cookies; a server error keeps them", async () => {
    const refused = backend(() =>
      json(401, { success: false, error: { code: "SESSION_EXPIRED" } }),
    );
    const out = await forwardStorefrontAuth(
      pageRequest("refresh", { body: {}, cookie: `${names.refresh}=old` }),
      ["refresh"],
      deps(refused.fetch),
    );
    expect(out.status).toBe(401);
    expect(cookieNamed(out, names.refresh)).toContain("Max-Age=0");

    const failing = backend(() => json(500, { success: false }));
    const kept = await forwardStorefrontAuth(
      pageRequest("refresh", { body: {}, cookie: `${names.refresh}=old` }),
      ["refresh"],
      deps(failing.fetch),
    );
    expect(kept.status).toBe(500);
    expect(setCookies(kept)).toEqual([]);
  });

  it("a backend that cannot be reached is an empty 502 (the page keeps its session)", async () => {
    const down = backend(() => Promise.reject(new TypeError("fetch failed")));
    const response = await forwardStorefrontAuth(
      pageRequest("refresh", { body: {}, cookie: `${names.refresh}=old` }),
      ["refresh"],
      deps(down.fetch),
    );
    expect(response.status).toBe(502);
    expect(await response.text()).toBe("");
    expect(setCookies(response)).toEqual([]);
  });

  it("refuses cookie calls that are not the website's own JSON calls (cross-site, other subdomain, form posts)", async () => {
    const api = backend(() => json(200, session("a", "r")));
    for (const headers of <Record<string, string>[]>[
      { "sec-fetch-site": "same-site" },
      { "sec-fetch-site": "cross-site" },
      { "content-type": "application/x-www-form-urlencoded" },
      { "content-type": "text/plain" },
    ]) {
      const response = await forwardStorefrontAuth(
        pageRequest("refresh", {
          body: {},
          cookie: `${names.refresh}=r`,
          headers,
        }),
        ["refresh"],
        deps(api.fetch),
      );
      expect(response.status).toBe(403);
    }
    expect(api.calls).toHaveLength(0);
  });

  it("logout revokes with the page's token and always clears the cookies", async () => {
    const api = backend(() =>
      json(200, { success: true, data: { success: true } }),
    );
    const response = await forwardStorefrontAuth(
      pageRequest("logout", {
        body: {},
        cookie: `${names.refresh}=r1`,
        headers: { authorization: "Bearer a1" },
      }),
      ["logout"],
      deps(api.fetch),
    );
    expect(api.calls.map((call) => call.url)).toEqual([
      "http://api.test/storefront/auth/logout",
    ]);
    expect(new Headers(api.calls[0]?.init.headers).get("authorization")).toBe(
      "Bearer a1",
    );
    expect(cookieNamed(response, names.refresh)).toContain("Max-Age=0");
    expect(cookieNamed(response, names.signedIn)).toContain("Max-Age=0");
  });

  it("logout without an access token (or with an expired one) revokes with a fresh one from the cookie", async () => {
    const api = backend((call) => {
      if (call.url.endsWith("/refresh"))
        return json(200, session("fresh", "r2"));
      const auth = new Headers(call.init.headers).get("authorization");
      return auth === "Bearer fresh"
        ? json(200, { success: true, data: { success: true } })
        : json(401, { success: false });
    });
    const noToken = await forwardStorefrontAuth(
      pageRequest("logout", { body: {}, cookie: `${names.refresh}=r1` }),
      ["logout"],
      deps(api.fetch),
    );
    expect(noToken.status).toBe(200);
    expect(api.calls.map((call) => call.url.split("/").pop())).toEqual([
      "refresh",
      "logout",
    ]);
    // The rotated token from that refresh is never handed out.
    expect(cookieNamed(noToken, names.refresh)).toContain("Max-Age=0");
    expect(JSON.stringify(await noToken.json())).not.toContain("r2");

    api.calls.length = 0;
    const expired = await forwardStorefrontAuth(
      pageRequest("logout-all", {
        body: {},
        cookie: `${names.refresh}=r1`,
        headers: { authorization: "Bearer old" },
      }),
      ["logout-all"],
      deps(api.fetch),
    );
    expect(expired.status).toBe(200);
    expect(api.calls.map((call) => call.url.split("/").pop())).toEqual([
      "logout-all",
      "refresh",
      "logout-all",
    ]);
  });

  it("logout with no session at all answers success and clears the cookies, without calling the backend", async () => {
    const api = backend(() => json(500, {}));
    const response = await forwardStorefrontAuth(
      pageRequest("logout", { body: {} }),
      ["logout"],
      deps(api.fetch),
    );
    expect(response.status).toBe(200);
    expect(api.calls).toHaveLength(0);
    expect(cookieNamed(response, names.signedIn)).toContain("Max-Age=0");
  });

  it("refuses odd paths without calling the backend", async () => {
    const api = backend(() => json(200, {}));
    for (const segments of [[], [".."], ["login", "..", "admin"], ["a%2Fb"]]) {
      const response = await forwardStorefrontAuth(
        pageRequest("x", { body: {} }),
        segments,
        deps(api.fetch),
      );
      expect(response.status).toBe(404);
    }
    expect(api.calls).toHaveLength(0);
  });
});
