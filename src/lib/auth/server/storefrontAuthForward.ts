import { NextResponse } from "next/server";
import { apiBaseUrl, appEnv } from "@/lib/config/runtime";
import { nameVisitor } from "@/lib/site/visitorAddress";
import {
  REFRESH_COOKIE_PATH,
  readCookie,
  sessionCookieNamesForHost,
  type SessionCookieNames,
} from "../sessionCookies";

/**
 * The website's server side of the shopper's sign-in (DECISIONS #11, UAE-G369).
 *
 * The browser calls the backend's sign-in routes on the website's own address
 * (`/storefront/auth/*`); src/proxy.ts sends those here instead of forwarding them
 * as they are. Each call is passed on to the backend, and:
 *
 * - an answer that carries a session (`data.token.refreshToken`: sign-in, sign-up,
 *   codes, Google/Apple, refresh) has the refresh token taken out of it and put in a
 *   first-party httpOnly cookie; the page gets the access token only;
 * - `refresh` sends the backend the token from that cookie (the browser has none);
 *   a refused refresh clears the cookie;
 * - `logout` / `logout-all` revoke the session (with a fresh access token from the
 *   cookie when the page has none or it expired) and always clear the cookie.
 *
 * The refresh token therefore never reaches a page script, and the backend needs no
 * CORS credentials: every call is same-origin for the browser.
 */

type Json = Record<string, unknown>;

/** Not passed on in either direction (RFC 9110 §7.6.1), or recomputed by fetch. */
const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "proxy-connection",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
]);

/** Response headers not copied: fetch has already decoded the body, and cookies are ours to set. */
const RESPONSE_DROPPED = new Set([
  ...HOP_BY_HOP,
  "content-encoding",
  "set-cookie",
]);

/** One path segment of a backend sign-in route (`login`, `email-code`, `google`). */
const SEGMENT = /^[A-Za-z0-9_-]+$/;

/** The calls that use the session cookie. */
const REFRESH = "refresh";
const LOGOUTS = new Set(["logout", "logout-all"]);

/** A refused refresh (bad, expired, revoked token): the cookie is dead. */
const REFUSED = new Set([400, 401, 403]);

/** How long the website waits for the backend (as Next's own forwarding: 30 s). */
const BACKEND_TIMEOUT_MS = 30_000;

export type ForwardDeps = {
  fetch?: typeof fetch;
  backend?: string;
  /** Overrides whether cookies get `Secure` (tests). */
  secure?: boolean;
};

type Context = {
  request: Request;
  path: string;
  backend: string;
  names: SessionCookieNames;
  secure: boolean;
  refreshCookie: string | null;
  fetch: typeof fetch;
};

export async function forwardStorefrontAuth(
  request: Request,
  segments: readonly string[],
  deps: ForwardDeps = {},
): Promise<Response> {
  if (
    segments.length === 0 ||
    !segments.every((segment) => SEGMENT.test(segment))
  ) {
    return envelope(404, "NOT_FOUND", "Not found");
  }
  const backend = (deps.backend ?? apiBaseUrl()).replace(/\/+$/, "");
  if (!backend)
    return new NextResponse(null, {
      status: 503,
      headers: { "cache-control": "no-store" },
    });

  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const names = sessionCookieNamesForHost(host);
  const ctx: Context = {
    request,
    path: segments.join("/"),
    backend,
    names,
    secure: deps.secure ?? cookiesSecure(request),
    refreshCookie: readCookie(request.headers.get("cookie"), names.refresh),
    fetch: deps.fetch ?? fetch,
  };

  const usesCookie = ctx.path === REFRESH || LOGOUTS.has(ctx.path);
  if (usesCookie && !sameOriginJsonCall(request)) {
    return envelope(
      403,
      "FORBIDDEN",
      "This request must come from the website itself.",
    );
  }

  try {
    if (ctx.path === REFRESH) return await refresh(ctx);
    if (LOGOUTS.has(ctx.path)) return await logout(ctx);
    return await passOn(ctx);
  } catch {
    // The backend was not reached or did not answer in time: an empty gateway error,
    // which the page reads as "unreachable" (never as a refused session).
    return new NextResponse(null, {
      status: 502,
      headers: { "cache-control": "no-store" },
    });
  }
}

/** Any other sign-in call: passed on; a session in the answer goes into the cookie. */
async function passOn(ctx: Context): Promise<Response> {
  const body = await readBody(ctx.request);
  const answer = await callBackend(
    ctx,
    ctx.path,
    body || null,
    ctx.request.headers.get("authorization"),
    {
      json: false,
    },
  );
  return toPage(ctx, answer, { onRefused: "keep" });
}

async function refresh(ctx: Context): Promise<Response> {
  const sent = parseJson(await readBody(ctx.request));
  // The cookie is the session. A token in the body is accepted only without one: the
  // one-time move of a session stored by an older version of the website (token.ts).
  const legacy =
    typeof sent?.refreshToken === "string" && sent.refreshToken
      ? sent.refreshToken
      : null;
  const refreshToken = ctx.refreshCookie ?? legacy;
  if (!refreshToken) {
    const response = envelope(
      401,
      "SESSION_EXPIRED",
      "Invalid or expired refresh token",
    );
    clearSessionCookies(response, ctx);
    return response;
  }
  const answer = await callBackend(
    ctx,
    REFRESH,
    JSON.stringify({ refreshToken }),
    null,
  );
  return toPage(ctx, answer, { onRefused: "clear" });
}

async function logout(ctx: Context): Promise<Response> {
  let authorization = ctx.request.headers.get("authorization");
  let refreshed = false;
  const freshAccess = async (): Promise<string | null> => {
    refreshed = true;
    if (!ctx.refreshCookie) return null;
    const answer = await callBackend(
      ctx,
      REFRESH,
      JSON.stringify({ refreshToken: ctx.refreshCookie }),
      null,
    );
    const access = answer.json ? accessTokenOf(answer.json) : null;
    return access ? `Bearer ${access}` : null;
  };
  if (!authorization) authorization = await freshAccess();
  if (!authorization) {
    // No session left to revoke: the page is signed out once the cookie is gone.
    const response = NextResponse.json(
      { success: true, data: { success: true } },
      { headers: noStore() },
    );
    clearSessionCookies(response, ctx);
    return response;
  }
  let answer = await callBackend(ctx, ctx.path, "{}", authorization);
  if (answer.status === 401 && !refreshed) {
    // The page's access token expired: revoke with a fresh one from the cookie.
    const retry = await freshAccess();
    if (retry) answer = await callBackend(ctx, ctx.path, "{}", retry);
  }
  const response = toPage(ctx, answer, {
    onRefused: "keep",
    withoutSession: true,
  });
  clearSessionCookies(response, ctx);
  return response;
}

type BackendAnswer = {
  status: number;
  headers: Headers;
  text: string;
  json: Json | null;
};

async function callBackend(
  ctx: Context,
  path: string,
  body: string | null,
  authorization: string | null,
  options: { json: boolean } = { json: true },
): Promise<BackendAnswer> {
  const search = new URL(ctx.request.url).search;
  // A body the website wrote itself is JSON; the page's own goes with its own content type.
  const headers = forwardedRequestHeaders(
    ctx,
    authorization,
    options.json && body !== null,
  );
  const res = await ctx.fetch(
    `${ctx.backend}/storefront/auth/${path}${search}`,
    {
      method: ctx.request.method,
      headers,
      body:
        body === null ||
        ctx.request.method === "GET" ||
        ctx.request.method === "HEAD"
          ? undefined
          : body,
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    },
  );
  const text = await res.text();
  return {
    status: res.status,
    headers: res.headers,
    text,
    json: parseJson(text),
  };
}

/**
 * The page's headers as the website's other forwarding sends them (src/proxy.ts:
 * everything but hop-by-hop headers; `x-forwarded-host` is the address the shopper
 * used), without the session cookies: the backend never sees the refresh cookie.
 */
function forwardedRequestHeaders(
  ctx: Context,
  authorization: string | null,
  jsonBody: boolean,
): Headers {
  const headers = new Headers();
  ctx.request.headers.forEach((value, name) => {
    const key = name.toLowerCase();
    if (HOP_BY_HOP.has(key) || key === "authorization" || key === "cookie")
      return;
    headers.set(name, value);
  });
  const cookies = withoutSessionCookies(
    ctx.request.headers.get("cookie"),
    ctx.names,
  );
  if (cookies) headers.set("cookie", cookies);
  const host = ctx.request.headers.get("host");
  if (host) headers.set("x-forwarded-host", host);
  if (authorization) headers.set("authorization", authorization);
  if (jsonBody) headers.set("content-type", "application/json");
  return nameVisitor(headers, ctx.request.headers);
}

function withoutSessionCookies(
  cookieHeader: string | null,
  names: SessionCookieNames,
): string {
  return (cookieHeader ?? "")
    .split(";")
    .map((part) => part.trim())
    .filter((part) => {
      if (!part) return false;
      const name = part.split("=")[0]?.trim();
      return name !== names.refresh && name !== names.signedIn;
    })
    .join("; ");
}

/**
 * The backend's answer as the page gets it: same status and body, except that a
 * session's refresh token is moved into the cookie.
 */
function toPage(
  ctx: Context,
  answer: BackendAnswer,
  options: { onRefused: "keep" | "clear"; withoutSession?: boolean },
): NextResponse {
  const headers = new Headers();
  answer.headers.forEach((value, name) => {
    if (!RESPONSE_DROPPED.has(name.toLowerCase())) headers.set(name, value);
  });
  headers.set("cache-control", "no-store");

  let body = answer.text;
  let session: { refreshToken: string; maxAge: number | undefined } | null =
    null;
  if (answer.json) {
    session = takeSession(answer.json);
    if (session) body = JSON.stringify(answer.json);
  }
  const response = new NextResponse(body || null, {
    status: answer.status,
    headers,
  });
  if (session && !options.withoutSession)
    setSessionCookies(response, ctx, session.refreshToken, session.maxAge);
  else if (options.onRefused === "clear" && REFUSED.has(answer.status))
    clearSessionCookies(response, ctx);
  return response;
}

/** Removes the refresh token from an answer (in place) and returns it. */
function takeSession(
  json: Json,
): { refreshToken: string; maxAge: number | undefined } | null {
  const data = isObject(json.data) ? json.data : null;
  if (!data) return null;
  const token = isObject(data.token) ? data.token : null;
  let refreshToken: string | null = null;
  let maxAge: number | undefined;
  if (token && typeof token.refreshToken === "string" && token.refreshToken) {
    refreshToken = token.refreshToken;
    if (
      typeof token.refreshExpiresIn === "number" &&
      token.refreshExpiresIn > 0
    )
      maxAge = token.refreshExpiresIn;
  }
  if (token) delete token.refreshToken;
  if (typeof data.refreshToken === "string") {
    refreshToken ??= data.refreshToken || null;
    delete data.refreshToken;
  }
  return refreshToken ? { refreshToken, maxAge } : null;
}

function accessTokenOf(json: Json): string | null {
  const data = isObject(json.data) ? json.data : null;
  const token = data && isObject(data.token) ? data.token : null;
  const access = token?.accessToken ?? data?.accessToken;
  return typeof access === "string" && access ? access : null;
}

function setSessionCookies(
  response: NextResponse,
  ctx: Context,
  refreshToken: string,
  maxAge: number | undefined,
): void {
  const base = {
    secure: ctx.secure,
    sameSite: "lax" as const,
    ...(maxAge ? { maxAge } : {}),
  };
  response.cookies.set(ctx.names.refresh, refreshToken, {
    ...base,
    httpOnly: true,
    path: REFRESH_COOKIE_PATH,
  });
  response.cookies.set(ctx.names.signedIn, "1", {
    ...base,
    httpOnly: false,
    path: "/",
  });
}

function clearSessionCookies(response: NextResponse, ctx: Context): void {
  const base = { secure: ctx.secure, sameSite: "lax" as const, maxAge: 0 };
  response.cookies.set(ctx.names.refresh, "", {
    ...base,
    httpOnly: true,
    path: REFRESH_COOKIE_PATH,
  });
  response.cookies.set(ctx.names.signedIn, "", {
    ...base,
    httpOnly: false,
    path: "/",
  });
}

/**
 * Calls that use the session cookie must come from the website's own pages: a JSON
 * body (a cross-site form cannot send one without the browser asking first, which
 * this website never allows) and, where the browser says, the same origin. Another
 * address of the same site (a market subdomain) is refused too.
 */
function sameOriginJsonCall(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  return (request.headers.get("content-type") ?? "")
    .toLowerCase()
    .startsWith("application/json");
}

/** Secure everywhere but a local server on plain http (a phone on the LAN). */
function cookiesSecure(request: Request): boolean {
  if (appEnv() !== "local") return true;
  const proto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  return (proto || new URL(request.url).protocol.replace(/:$/, "")) === "https";
}

async function readBody(request: Request): Promise<string | null> {
  if (request.method === "GET" || request.method === "HEAD") return null;
  return request.text();
}

function parseJson(text: string | null): Json | null {
  if (!text) return null;
  try {
    const value: unknown = JSON.parse(text);
    return isObject(value) ? value : null;
  } catch {
    return null;
  }
}

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function noStore(): HeadersInit {
  return { "cache-control": "no-store" };
}

function envelope(status: number, code: string, message: string): NextResponse {
  return NextResponse.json(
    { success: false, error: { code, message } },
    { status, headers: noStore() },
  );
}
