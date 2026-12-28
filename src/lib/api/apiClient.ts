import { env } from "@/lib/config/env";
import { endSession } from "@/lib/auth/endSession";
import { promotionPreviewHeaders } from "@/features/promotions/utils/promotionPreview";
import {
  accessTokenGeneration,
  getAccessToken,
  hasStoredSession,
  legacyRefreshToken,
  removeLegacyTokens,
  setAccessToken,
} from "@/lib/auth/token";
import {
  isShopUnavailablePath,
  SHOP_UNAVAILABLE_CODES,
  SHOP_UNAVAILABLE_PATH,
} from "@/lib/storefront/brand";
import { ApiClientError, CLIENT_ERROR_CODES, type ApiErrorBody } from "./apiError";
import { resolveStorefrontHost } from "./storefrontHost";
import { sitePagesTag } from "@/lib/site/siteIntegrations.types";
import { behaviorIdentityHeaders } from "@/lib/analytics/tracker";
import { getOrCreateGuestToken } from "@/features/cart/utils/guestToken";

type ApiEnvelope<T> = {
  success: boolean;
  data?: T;
  error?: ApiErrorBody;
  errors?: unknown[];
  meta?: { requestId?: string; path?: string; timestamp?: string };
};

type RequestOptions = {
  headers?: HeadersInit;
  signal?: AbortSignal;
  skipAuth?: boolean;
  /**
   * A call about the shopper's own bag, checkout or order (UAE-G911): sent as the signed-in
   * customer (bearer) when this browser holds a session, else as the guest (`guestToken` on the
   * query). Decided here, when the call is sent and after the page's session restore, never when
   * the caller builds its URL: a URL built while the session was still being restored went out as
   * the guest and the backend refused the customer's own order (403).
   */
  shopper?: boolean;
  /**
   * The request outlives the page (fetch `keepalive`): for small reports sent just before the page
   * leaves, e.g. a redirect to a payment gateway (UAE-G1181).
   */
  keepalive?: boolean;
};

/**
 * How a session refresh ended: a new token, the refresh token refused (the
 * session is over), or the server not reached / failing (the session may still
 * be good: never sign the shopper out for that).
 */
export type RefreshOutcome = "refreshed" | "rejected" | "unreachable";

let refreshInFlight: Promise<RefreshOutcome> | null = null;
/** True once this page's first session refresh has ended, whatever its outcome. */
let sessionRestoreSettled = false;

/**
 * The page's language (`<html lang>`), sent as `x-storefront-language` so the
 * backend writes emails (sign-in codes, welcome) in the language the shopper
 * is reading. Server-side calls send none; the backend then uses the brand default.
 */
export function pageLanguage(): string | null {
  if (typeof document === "undefined") return null;
  const lang = document.documentElement.lang?.trim();
  return lang || null;
}

const PUBLIC_AUTH_PATH =
  /^\/storefront\/auth\/(login|register|refresh|verify-|forgot-password|reset-password|otp\/|oauth\/(google|apple|code))/;

/**
 * One refresh at a time across all tabs of this address (Web Locks, where the
 * browser has them): the refresh token rotates, so two tabs refreshing with the same
 * cookie at once could leave the browser holding the replaced one.
 */
async function withRefreshLock<T>(work: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  if (!locks?.request) return work();
  return locks.request("sa-storefront-refresh", work) as Promise<T>;
}

/**
 * A new access token from the website's refresh route. The refresh token is the
 * httpOnly cookie the website's server reads (UAE-G369): the page sends none, except
 * once to move a session an older version of the website kept in localStorage.
 */
async function tryRefresh(): Promise<RefreshOutcome> {
  if (refreshInFlight) return refreshInFlight;

  const seen = accessTokenGeneration();
  refreshInFlight = withRefreshLock(async (): Promise<RefreshOutcome> => {
    // Another tab refreshed, signed in or signed out while this one waited: use that.
    if (accessTokenGeneration() !== seen) return getAccessToken() ? "refreshed" : "rejected";
    const legacy = legacyRefreshToken();
    if (!legacy && !hasStoredSession()) return "rejected";

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const storefrontHost = await resolveStorefrontHost();
      if (storefrontHost) headers["x-storefront-host"] = storefrontHost;
      const res = await fetch(`${env.apiBaseUrl}/storefront/auth/refresh`, {
        method: "POST",
        headers,
        credentials: "same-origin",
        body: JSON.stringify(legacy ? { refreshToken: legacy } : {}),
      });
      // 5xx and rate limits say nothing about the session.
      if (res.status >= 500 || res.status === 429) return "unreachable";
      // Exchanged or refused: either way the old localStorage copy is done with.
      removeLegacyTokens();
      if (!res.ok) return "rejected";
      const json = (await res.json()) as ApiEnvelope<{
        token?: { accessToken: string };
        accessToken?: string;
      }>;
      const access = json.data?.token?.accessToken ?? json.data?.accessToken;
      if (!json.success || !access) return "rejected";
      setAccessToken(access);
      return "refreshed";
    } catch {
      // Offline, connection reset, unreadable reply.
      return "unreachable";
    }
  }).finally(() => {
    refreshInFlight = null;
    sessionRestoreSettled = true;
  });

  return refreshInFlight;
}

/**
 * Waits, on a new page, until the session this browser holds has been restored (the access token
 * is in memory only, so a new page has none until the refresh route answers). Immediate when there
 * is no stored session, a token is already here, on the server, or once the first restore ended
 * (signed in, refused, or the server not reached: then the call goes as it is). Shares the
 * single refresh the session bootstrap (AuthSessionProvider) starts.
 */
export async function awaitSessionReady(): Promise<void> {
  if (typeof window === "undefined" || sessionRestoreSettled || getAccessToken()) return;
  if (!hasStoredSession() && !legacyRefreshToken()) return;
  await tryRefresh();
}

/** `path` with the guest token on its query, when the shopper call goes without a session. */
function withShopperIdentity(path: string, options: RequestOptions): string {
  if (!options.shopper || getAccessToken() || typeof window === "undefined") return path;
  const guestToken = getOrCreateGuestToken();
  if (!guestToken) return path;
  const [base, hash = ""] = path.split("#");
  const url = new URL(base, "http://shopper.invalid");
  url.searchParams.set("guestToken", guestToken);
  return `${url.pathname}${url.search}${hash ? `#${hash}` : ""}`;
}

/** The headers every call to the API carries: sign-in token, storefront host, page language. */
async function requestHeaders(options: RequestOptions, hasBody: boolean): Promise<Headers> {
  const headers = new Headers(options.headers);
  if (hasBody && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (!options.skipAuth) {
    const token = getAccessToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  const storefrontHost = await resolveStorefrontHost();
  if (storefrontHost) headers.set("x-storefront-host", storefrontHost);
  const language = pageLanguage();
  if (language) headers.set("x-storefront-language", language);
  // The shopper's behaviour ids (only with analytics consent), so the server's observations of this
  // call join their session in the reports (tracker.behaviorIdentityHeaders).
  for (const [name, value] of Object.entries(behaviorIdentityHeaders() ?? {})) headers.set(name, value);
  // A discount preview from the admin (draft slides, banners, top bar): promotionPreview.ts.
  for (const [name, value] of Object.entries(promotionPreviewHeaders())) headers.set(name, value);
  return headers;
}

/**
 * A read made while the server renders a page carries the address's pages tag (UAE-G452): the
 * page's cached copy is then expired by the backend's catalogue refresh after a price, stock or
 * visibility change. Tags only: how long the read is kept is unchanged.
 */
function serverPageTags(method: string, headers: Headers): { next?: { tags: string[] } } {
  if (typeof window !== "undefined" || method !== "GET") return {};
  const host = headers.get("x-storefront-host");
  return host ? { next: { tags: [sitePagesTag(host)] } } : {};
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
  retried = false,
): Promise<T> {
  if (!options.skipAuth) await awaitSessionReady();
  // Files (FormData) go as they are: the browser sets the multipart type and boundary.
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const headers = await requestHeaders(options, body !== undefined && !isForm);
  const sentAsSignedIn = headers.has("Authorization");

  const res = await fetch(`${env.apiBaseUrl}${withShopperIdentity(path, options)}`, {
    method,
    headers,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    signal: options.signal,
    ...(options.keepalive ? { keepalive: true } : {}),
    ...serverPageTags(method, headers),
  });

  let json: ApiEnvelope<T> | null = null;
  const text = await res.text();
  if (text) {
    try {
      json = JSON.parse(text) as ApiEnvelope<T>;
    } catch {
      // The API always answers in JSON. A server error that isn't JSON comes from what stands in
      // front of it (the site's proxy, a gateway) when the API can't be reached: say so (U107),
      // not "something went wrong".
      throw new ApiClientError(res.status, {
        code: res.status >= 500 ? CLIENT_ERROR_CODES.unreachable : CLIENT_ERROR_CODES.unexpectedResponse,
      });
    }
  } else if (res.status >= 502 && res.status <= 504) {
    // An empty gateway error: the API didn't answer.
    throw new ApiClientError(res.status, { code: CLIENT_ERROR_CODES.unreachable });
  }

  const errorCode =
    json?.error && typeof json.error === "object" ? json.error.code : undefined;
  /** Business 401 (e.g. coupon needs login) — not a dead session. */
  const isBusinessUnauthorized = errorCode === "COUPON_REQUIRES_LOGIN";

  const canRefresh =
    res.status === 401 &&
    !isBusinessUnauthorized &&
    !options.skipAuth &&
    !retried &&
    !PUBLIC_AUTH_PATH.test(path);

  if (canRefresh) {
    const outcome = await tryRefresh();
    if (outcome === "refreshed") {
      return request<T>(method, path, body, options, true);
    }
    if (outcome === "unreachable") {
      // The session may still be good: keep it, report the request as failed.
      throw new ApiClientError(503, { code: CLIENT_ERROR_CODES.unreachable });
    }
    endSession();
    throw new ApiClientError(401, { code: CLIENT_ERROR_CODES.sessionEnded });
  }

  // Refused while sent without a session the browser does hold (its restore had not answered, or
  // another tab rotated the token): once, after the session is back, as the customer (UAE-G911).
  if (
    res.status === 403 &&
    !sentAsSignedIn &&
    !options.skipAuth &&
    !retried &&
    !PUBLIC_AUTH_PATH.test(path) &&
    typeof window !== "undefined" &&
    hasStoredSession()
  ) {
    if (getAccessToken() || (await tryRefresh()) === "refreshed") {
      return request<T>(method, path, body, options, true);
    }
  }

  if (
    res.status === 400 &&
    errorCode &&
    SHOP_UNAVAILABLE_CODES.has(errorCode) &&
    typeof window !== "undefined" &&
    !isShopUnavailablePath()
  ) {
    window.location.assign(SHOP_UNAVAILABLE_PATH);
  }

  if (!res.ok || json?.success === false) {
    throw new ApiClientError(
      res.status,
      json?.error ?? (text || "Request failed"),
      json?.meta?.requestId,
      json?.data,
      json?.errors,
    );
  }

  return (json?.data as T) ?? (undefined as T);
}

export function apiGet<T>(path: string, options?: RequestOptions) {
  return request<T>("GET", path, undefined, options);
}

export function apiPost<T>(path: string, body?: unknown, options?: RequestOptions) {
  return request<T>("POST", path, body, options);
}

export function apiPatch<T>(path: string, body?: unknown, options?: RequestOptions) {
  return request<T>("PATCH", path, body, options);
}

export function apiPut<T>(path: string, body?: unknown, options?: RequestOptions) {
  return request<T>("PUT", path, body, options);
}

export function apiDelete<T>(path: string, options?: RequestOptions) {
  return request<T>("DELETE", path, undefined, options);
}

/*
 * Calls about the shopper's own bag, checkout and orders: the customer's session when this browser
 * holds one, else the guest token, decided when the call is sent (`RequestOptions.shopper`).
 */
export function shopperGet<T>(path: string, options?: RequestOptions) {
  return request<T>("GET", path, undefined, { ...options, shopper: true });
}

export function shopperPost<T>(path: string, body?: unknown, options?: RequestOptions) {
  return request<T>("POST", path, body, { ...options, shopper: true });
}

export function shopperPatch<T>(path: string, body?: unknown, options?: RequestOptions) {
  return request<T>("PATCH", path, body, { ...options, shopper: true });
}

export function shopperPut<T>(path: string, body?: unknown, options?: RequestOptions) {
  return request<T>("PUT", path, body, { ...options, shopper: true });
}

export function shopperDelete<T>(path: string, options?: RequestOptions) {
  return request<T>("DELETE", path, undefined, { ...options, shopper: true });
}

/**
 * POSTs and reads an answer that streams back as server-sent events (text/event-stream), calling
 * `onEvent` for each event in order. Same headers and session refresh as every other call. A problem
 * found before the stream starts comes back as the normal JSON envelope and throws ApiClientError,
 * like apiPost. `options.signal` cancels the request and the reading (also after a session refresh);
 * the promise then rejects with the signal's AbortError (see `isAbortError`) and no further event is passed on.
 */
export async function apiPostStream(
  path: string,
  body: unknown,
  onEvent: (event: string, data: unknown) => void,
  options: RequestOptions = {},
  retried = false,
): Promise<void> {
  if (!options.skipAuth) await awaitSessionReady();
  const headers = await requestHeaders(options, true);
  headers.set("Accept", "text/event-stream");
  const res = await fetch(`${env.apiBaseUrl}${withShopperIdentity(path, options)}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: options.signal,
  });

  if (!(res.headers.get("content-type") ?? "").includes("text/event-stream") || !res.body) {
    if (res.status === 401 && !options.skipAuth && !retried) {
      const outcome = await tryRefresh();
      if (outcome === "refreshed") return apiPostStream(path, body, onEvent, options, true);
      if (outcome === "unreachable") throw new ApiClientError(503, { code: CLIENT_ERROR_CODES.unreachable });
      endSession();
      throw new ApiClientError(401, { code: CLIENT_ERROR_CODES.sessionEnded });
    }
    const text = await res.text();
    let json: ApiEnvelope<unknown> | null = null;
    try {
      json = text ? (JSON.parse(text) as ApiEnvelope<unknown>) : null;
    } catch {
      json = null;
    }
    throw new ApiClientError(
      res.status >= 400 ? res.status : 502,
      json?.error ?? { code: res.status >= 500 || !json ? CLIENT_ERROR_CODES.unreachable : CLIENT_ERROR_CODES.unexpectedResponse },
      json?.meta?.requestId,
    );
  }

  const reader = res.body.getReader();
  // Stop / closing the chat: stop reading at once, even if the body does not end by itself.
  const signal = options.signal;
  const onAbort = () => void reader.cancel().catch(() => undefined);
  signal?.addEventListener("abort", onAbort, { once: true });
  // Aborted before the listener was added (between the response and here): no event would come.
  if (signal?.aborted) onAbort();
  const decoder = new TextDecoder();
  // Text not yet split into lines; a CR at its very end may be the first half of a CRLF.
  let pending = "";
  let buffer = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      signal?.throwIfAborted();
      pending += value ? decoder.decode(value, { stream: true }) : "";
      if (done) pending += decoder.decode();
      const cut = !done && pending.endsWith("\r") ? pending.length - 1 : pending.length;
      // Lines end with LF, CRLF or CR (text/event-stream).
      buffer += pending.slice(0, cut).replace(/\r\n?/g, "\n");
      pending = pending.slice(cut);
      let end = buffer.indexOf("\n\n");
      while (end !== -1) {
        dispatchStreamEvent(buffer.slice(0, end), onEvent);
        signal?.throwIfAborted();
        buffer = buffer.slice(end + 2);
        end = buffer.indexOf("\n\n");
      }
      if (done) break;
    }
    if (buffer.trim()) dispatchStreamEvent(buffer, onEvent);
  } catch (error) {
    // Any failure (an abort, a reader error, an event handler throwing): release the stream so the
    // connection is not left open behind us.
    void reader.cancel().catch(() => undefined);
    throw error;
  } finally {
    signal?.removeEventListener("abort", onAbort);
  }
}

/**
 * One server-sent event block. Comment lines (": keep-alive") are skipped; a block with only comments
 * is not an event. An event named without data (`event: reset`) comes with `{}`.
 */
function dispatchStreamEvent(block: string, onEvent: (event: string, data: unknown) => void) {
  let event: string | null = null;
  const data: string[] = [];
  for (const line of block.split("\n")) {
    if (!line || line.startsWith(":")) continue;
    const colon = line.indexOf(":");
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? "" : line.slice(colon + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "event") event = value.trim();
    else if (field === "data") data.push(value);
  }
  if (data.length === 0) {
    if (event) onEvent(event, {});
    return;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(data.join("\n"));
  } catch {
    return;
  }
  onEvent(event || "message", parsed);
}

/** Expose refresh for session bootstrap (single-flight). */
export function refreshAccessToken(): Promise<RefreshOutcome> {
  return tryRefresh();
}

/** Tests only: a new page (no session restore has run yet). */
export function resetSessionRestoreForTests(): void {
  sessionRestoreSettled = false;
  refreshInFlight = null;
}
