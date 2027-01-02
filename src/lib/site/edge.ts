import { env } from "@/lib/config/env";

/**
 * The hosting edge in front of the brand websites (Azure Front Door, see
 * docs/multibrand/DEPLOYMENT_PLAN.md). Requests are served only when they come
 * through it, so the headers it sets can be trusted:
 *
 * - `x-azure-fdid`: the Front Door profile id; it must be one of
 *   `TRUSTED_EDGE_IDS` (server setting, comma-separated: two ids while a new
 *   profile takes over). Anyone reaching the app directly is refused.
 * - `x-forwarded-host`: the address the shopper used (Front Door sends the app
 *   its own host name).
 * - `x-client-country`: the visitor's country, a hint only. Front Door's rule set
 *   first overwrites any value a client sent, then sets the country per market
 *   country (geo match). Its geo match reads the "remote address", which Front Door
 *   takes from X-Forwarded-For when a client sends one (Azure QA-41, 2026-12-11), and
 *   only that field supports a geo match, so a visitor can choose the country it
 *   reports. It may therefore only suggest things the shopper could choose anyway
 *   (the "switch to your country's market" prompt, the address form's first country).
 *   Never use it for prices, shipping, payment rules, fraud checks or anything the
 *   backend enforces: those follow the market the shopper is in.
 *
 * Staging and production must be configured; local and dev may run without an
 * edge (forwarded headers are then taken as sent).
 */
export const EDGE_ID_HEADER = "x-azure-fdid";
export const EDGE_COUNTRY_HEADER = "x-client-country";

export type EdgeCheck = "trusted" | "untrusted" | "misconfigured";

type EdgeEnv = { trustedEdgeIds?: string; appEnv?: string };

export function trustedEdgeIds(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((id) => id.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * What the website's own calls to the backend carry, so that the backend's gate lets them in: it
 * answers only calls with our Front Door's id, and ours reach it inside the hosting network, without
 * passing Front Door (UAE-G1658). Empty without an edge, and in the browser, which calls the website.
 * Always the same value, so Next's cached reads stay shared.
 */
export function backendGateHeaders(): Record<string, string> {
  const id = typeof window === "undefined" ? trustedEdgeIds(process.env.TRUSTED_EDGE_IDS)[0] : undefined;
  return id ? { [EDGE_ID_HEADER]: id } : {};
}

/** Staging and production serve only through the edge. */
export function edgeRequired(appEnv: string | undefined): boolean {
  return appEnv === "production" || appEnv === "staging";
}

function current(): Required<EdgeEnv> {
  return {
    trustedEdgeIds: process.env.TRUSTED_EDGE_IDS ?? "",
    appEnv: env.appEnv,
  };
}

/** Whether this request came through the configured edge. */
export function edgeCheck(headers: Headers, settings: EdgeEnv = current()): EdgeCheck {
  const ids = trustedEdgeIds(settings.trustedEdgeIds);
  if (!ids.length) return edgeRequired(settings.appEnv) ? "misconfigured" : "trusted";
  const sent = headers.get(EDGE_ID_HEADER)?.trim().toLowerCase() ?? "";
  return sent && ids.includes(sent) ? "trusted" : "untrusted";
}

/** Refuses to start a staging / production server that has no edge configured. */
export function assertEdgeConfigured(settings: EdgeEnv = current()): void {
  if (edgeRequired(settings.appEnv) && !trustedEdgeIds(settings.trustedEdgeIds).length) {
    throw new Error(
      `TRUSTED_EDGE_IDS is required when the website runs as ${settings.appEnv}: it serves only requests from its Front Door profile.`,
    );
  }
}

/** The visitor's country from the edge (call only for a trusted request). */
export function visitorCountry(headers: Headers): string | null {
  const value = headers.get(EDGE_COUNTRY_HEADER)?.trim().toUpperCase();
  return value && /^[A-Z]{2}$/.test(value) && value !== "ZZ" && value !== "XX" ? value : null;
}

/**
 * A test switch for the visitor's country, for development only (owner 2026-12-12: "will we see
 * [the country prompt] on azure dev?" Dev has no edge, so no country). `?visitorCountry=SA` makes
 * the site act as if the edge had said Saudi Arabia, kept in an HttpOnly cookie until
 * `?visitorCountry=` (empty) clears it. Only when the environment is exactly `local` or `dev`: a
 * missing or misspelt APP_ENV reads as production (`appEnv()`), and staging and production ignore
 * the parameter and the cookie. Like the edge's country, it only feeds the market suggestion and
 * the address fields' starting country, never prices, shipping, payment or fraud checks.
 */
export const DEV_COUNTRY_PARAM = "visitorCountry";
export const DEV_COUNTRY_COOKIE = "dev-visitor-country";

/** Whether the test switch may be used in this environment. */
export function devCountryAllowed(appEnv: string | undefined): boolean {
  return appEnv === "local" || appEnv === "dev";
}

/**
 * The country the test switch gives, and what to do with its cookie.
 * `cookie`: undefined = leave it, null = delete it, a code = set it.
 */
export function devVisitorCountry(input: {
  appEnv: string | undefined;
  /** The `visitorCountry` query parameter: null when absent, "" to clear. */
  param: string | null;
  /** The switch's cookie the browser sent. */
  sent: string | null | undefined;
}): { country: string | null; cookie: string | null | undefined } {
  if (!devCountryAllowed(input.appEnv)) return { country: null, cookie: undefined };
  const code = (value: string | null | undefined) => {
    const upper = value?.trim().toUpperCase() ?? "";
    return /^[A-Z]{2}$/.test(upper) ? upper : null;
  };
  if (input.param !== null) {
    const asked = code(input.param);
    return { country: asked, cookie: asked ?? null };
  }
  return { country: code(input.sent), cookie: undefined };
}
