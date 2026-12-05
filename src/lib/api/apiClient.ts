import { env } from "@/lib/config/env";
import { endSession } from "@/lib/auth/endSession";
import { promotionPreviewHeaders } from "@/features/promotions/utils/promotionPreview";
import { getAccessToken, getRefreshToken, setTokens } from "@/lib/auth/token";
import {
  isShopUnavailablePath,
  SHOP_UNAVAILABLE_CODES,
  SHOP_UNAVAILABLE_PATH,
} from "@/lib/storefront/brand";
import { ApiClientError, CLIENT_ERROR_CODES, type ApiErrorBody } from "./apiError";
import { resolveStorefrontHost } from "./storefrontHost";
import { behaviorIdentityHeaders } from "@/lib/analytics/tracker";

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
};

/**
 * How a session refresh ended: a new token, the refresh token refused (the
 * session is over), or the server not reached / failing (the session may still
 * be good: never sign the shopper out for that).
 */
export type RefreshOutcome = "refreshed" | "rejected" | "unreachable";

let refreshInFlight: Promise<RefreshOutcome> | null = null;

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

async function tryRefresh(): Promise<RefreshOutcome> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async (): Promise<RefreshOutcome> => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return "rejected";

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const storefrontHost = await resolveStorefrontHost();
      if (storefrontHost) headers["x-storefront-host"] = storefrontHost;
      const res = await fetch(`${env.apiBaseUrl}/storefront/auth/refresh`, {
        method: "POST",
        headers,
        body: JSON.stringify({ refreshToken }),
      });
      // 5xx and rate limits say nothing about the session.
      if (res.status >= 500 || res.status === 429) return "unreachable";
      if (!res.ok) return "rejected";
      const json = (await res.json()) as ApiEnvelope<{
        token?: {
          accessToken: string;
          refreshToken?: string;
        };
        accessToken?: string;
        refreshToken?: string;
      }>;
      const access = json.data?.token?.accessToken ?? json.data?.accessToken;
      const nextRefresh =
        json.data?.token?.refreshToken ?? json.data?.refreshToken;
      if (!json.success || !access) return "rejected";
      setTokens(access, nextRefresh);
      return "refreshed";
    } catch {
      // Offline, connection reset, unreadable reply.
      return "unreachable";
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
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

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
  retried = false,
): Promise<T> {
  const headers = await requestHeaders(options, body !== undefined);

  const res = await fetch(`${env.apiBaseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: options.signal,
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

/**
 * POSTs and reads an answer that streams back as server-sent events (text/event-stream), calling
 * `onEvent` for each event in order. Same headers and session refresh as every other call. A problem
 * found before the stream starts comes back as the normal JSON envelope and throws ApiClientError,
 * like apiPost.
 */
export async function apiPostStream(
  path: string,
  body: unknown,
  onEvent: (event: string, data: unknown) => void,
  options: RequestOptions = {},
  retried = false,
): Promise<void> {
  const headers = await requestHeaders(options, true);
  headers.set("Accept", "text/event-stream");
  const res = await fetch(`${env.apiBaseUrl}${path}`, {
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
  const decoder = new TextDecoder();
  let buffer = "";
  const dispatch = (block: string) => {
    let event = "message";
    const data: string[] = [];
    for (const line of block.split("\n")) {
      if (line.startsWith("event:")) event = line.slice(6).trim();
      else if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
    }
    // A comment (": keep-alive") has no data.
    if (data.length === 0) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(data.join("\n"));
    } catch {
      return;
    }
    onEvent(event, parsed);
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (value) buffer += decoder.decode(value, { stream: !done });
    buffer = buffer.replace(/\r\n/g, "\n");
    let end = buffer.indexOf("\n\n");
    while (end !== -1) {
      dispatch(buffer.slice(0, end));
      buffer = buffer.slice(end + 2);
      end = buffer.indexOf("\n\n");
    }
    if (done) break;
  }
  if (buffer.trim()) dispatch(buffer);
}

/** Expose refresh for session bootstrap (single-flight). */
export function refreshAccessToken(): Promise<RefreshOutcome> {
  return tryRefresh();
}
