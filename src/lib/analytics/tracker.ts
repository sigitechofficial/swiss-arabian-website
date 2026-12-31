import { awaitSessionReady, refreshAccessToken } from "@/lib/auth/sessionRefresh";
import { getAccessToken } from "@/lib/auth/token";
import { tokenCustomer } from "@/lib/auth/tokenCustomer";
import { withoutMarketSegment } from "@/lib/site/marketLink";
import { pagePathWithoutKeys } from "./pageWithoutKeys";
import { resolveStorefrontHost } from "@/lib/api/storefrontHost";
import { env } from "@/lib/config/env";
import { storefrontContextQuery } from "@/lib/storefront/context";
import { getConsentDecision, hasConsent, isMarketConsentRequired, setConsent } from "@/lib/consent/consent";
import { readAcquisition, type AcquisitionContext } from "./acquisition";

/**
 * First-party behavior tracker. Sends browser events to our own backend
 * (POST /storefront/analytics/events, contract behavior_event_v1) so our history never depends on a
 * third-party SDK. Off unless "First-party tracking" is on for the market in the admin switchboard (settings
 * phase 11; was NEXT_PUBLIC_TRACKING_ENABLED); the backend applies its own
 * enable flag and consent policy on top.
 *
 * Privacy: only the pathname is sent (never the query string or full URL), no e-mail/phone/name, and
 * a client-side DENIED consent drops every event before it is queued.
 *
 * Consent (REPORTING_PIPELINE_DESIGN.md §5.12 / §5.13 G4), see `trackingMode()`:
 * - analytics allowed: events with the stored visitor and session ids (a returning visitor is known);
 * - no choice made yet: events are still sent, anonymously: ids kept for this tab only (sessionStorage,
 *   gone when the tab closes; nothing in localStorage, no cookie; client decision 2026-11-27) and no
 *   consent state, so the backend applies the market's policy (by default it counts
 *   the visit with a visitor id that lasts one store day, never linked to a customer, no plain search
 *   words; or drops it when the market says so);
 * - analytics refused: nothing is sent, and what was waiting is dropped.
 *
 * Sign-in: events go with the shopper's access token, so the backend knows whose they are. The first
 * send waits (shortly) for the page's session restore, and an expired token is refreshed once. An
 * event is never sent as another shopper than the one signed in when it happened: it then goes
 * without a token.
 */
/** NOT_REQUIRED: no choice made in a market that does not ask for consent (as Shopify there). */
export type TrackingConsent = "GRANTED" | "DENIED" | "UNKNOWN" | "NOT_REQUIRED";
export type TrackProperties = Record<string, string | number | boolean | null | undefined>;

export type BehaviorEventV1 = {
  contractVersion: "behavior_event_v1";
  eventId: string;
  eventName: string;
  occurredAt: string;
  visitorId: string;
  sessionId: string;
  sequence: number;
  properties: Record<string, string | number | boolean>;
  /** Where the visit came from: only on the first event after landing (see ./acquisition). */
  acquisition?: AcquisitionContext;
};

const VISITOR_KEY = "sa_visitor_id";
const SESSION_KEY = "sa_session";
const SESSION_IDLE_MS = 30 * 60_000;
const FLUSH_DELAY_MS = 2_000;
const BATCH_SIZE = 20;
const MAX_QUEUE = 200;
const DEDUPE_WINDOW_MS = 3_000;
const MAX_PROPERTIES = 20;
/** The longest a send waits for the session (its restore on a new page, a refresh): then it goes without. */
const SESSION_WAIT_MS = 3_000;

let queue: BehaviorEventV1[] = [];
let sequence = 0;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let listenersBound = false;
const recentSignatures = new Map<string, number>();
/**
 * Events recorded before the shopper chose (anonymous). They are sent without a consent state even if
 * the shopper allows analytics before they leave: consent is not given backwards.
 */
const anonymousEvents = new WeakSet<BehaviorEventV1>();
/**
 * The customer signed in when the event happened, or it was first sent as. None: nobody yet (a guest,
 * or a new page whose session is still being restored), so it may go with the shopper signed in by then.
 */
const eventShopper = new WeakMap<BehaviorEventV1, string>();
/** This page's one wait for the session restore. */
let sessionRestored: Promise<unknown> | null = null;
/** An expired token whose refresh was refused: the session is over, so it is not tried again. */
let refusedToken: string | null = null;

/**
 * The landing address's acquisition, read when the page loads (the address still has its campaign
 * tags; client-side navigation drops them) and kept in memory for the page, never stored. It goes
 * with the first anonymous event and again with the first event after the shopper allows analytics
 * (a market may drop visits without consent; the session then still knows where it came from; when
 * both arrive, the session takes the first, same values). `undefined`: not read yet; `null`: none.
 */
let landingAcquisition: AcquisitionContext | null | undefined;
const acquisitionSentAs = new Set<TrackingMode>();

function captureLandingAcquisition(): void {
  if (landingAcquisition !== undefined || typeof window === "undefined") return;
  try {
    landingAcquisition = readAcquisition(window.location, document.referrer);
  } catch {
    landingAcquisition = null;
  }
}

// Read at the start of the page, before the router changes the address.
captureLandingAcquisition();

export function uuidv4(): string {
  const c = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (c?.randomUUID) return c.randomUUID();
  const bytes = new Uint8Array(16);
  if (c?.getRandomValues) c.getRandomValues(bytes);
  else for (let i = 0; i < 16; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * How the tracker may record this shopper (§5.13 G4): IDENTIFIED with analytics consent, or with no
 * choice in a market that does not require consent (as Shopify there); ANONYMOUS before any choice
 * where consent is required (this tab's ids only); OFF once analytics was refused.
 */
export type TrackingMode = "IDENTIFIED" | "ANONYMOUS" | "OFF";

export function trackingMode(): TrackingMode {
  const consent = getTrackingConsent();
  if (consent === "GRANTED" || consent === "NOT_REQUIRED") return "IDENTIFIED";
  return consent === "UNKNOWN" ? "ANONYMOUS" : "OFF";
}

/**
 * The shopper's analytics answer from the cookie banner (`@/lib/consent`). With no answer for
 * analytics (nothing chosen, or a stored choice that never showed analytics, e.g. made while the
 * tracker was off), what the market's rule says: NOT_REQUIRED where it does not ask, UNKNOWN where it
 * does. Only a refusal the shopper gave is DENIED.
 */
export function getTrackingConsent(): TrackingConsent {
  const decision = getConsentDecision("analytics");
  if (decision === null) return isMarketConsentRequired() ? "UNKNOWN" : "NOT_REQUIRED";
  return decision ? "GRANTED" : "DENIED";
}

/** Sets only the analytics choice, keeping marketing as it was. Denying also clears anything not yet sent. */
export function setTrackingConsent(value: "granted" | "denied"): void {
  if (typeof window === "undefined") return;
  // Only analytics is answered here; marketing keeps its own answer (or stays unanswered).
  setConsent({ analytics: value === "granted" }, ["analytics"]);
  if (value === "denied") queue = [];
}

/** Drops events waiting to be sent (analytics was refused). */
export function clearTrackingQueue(): void {
  queue = [];
}

/**
 * Where the visitor and session ids are kept (§5.13 G4, client decision 2026-11-27):
 * - LASTING: analytics or marketing allowed: the visitor id and the session id in localStorage, shared
 *   by every tab like Shopify's visitor and session cookies (a returning visitor is known; a session
 *   is 30 minutes rolling across all tabs; on-site messages need the visitor id).
 * - TAB: no analytics answer yet: both in sessionStorage only, so they last for this tab (through
 *   refreshes and full page loads) and go when the tab closes; nothing in localStorage, no cookie.
 * - MEMORY: analytics refused: per-page ids that are never stored (nothing is sent then anyway).
 */
type IdStore = "LASTING" | "TAB" | "MEMORY";

function idStore(): IdStore {
  if (hasConsent("analytics") || hasConsent("marketing")) return "LASTING";
  // No analytics answer yet (nothing chosen, or analytics never shown): this tab's ids, as before a choice.
  return getConsentDecision("analytics") === null ? "TAB" : "MEMORY";
}

/** The anonymous visitor id of this tab before any choice (sessionStorage; removed on refusal). */
const TAB_VISITOR_KEY = "sa_anon_visitor";

/** Per-page fallback when nothing may be stored, or storage is blocked. */
let pageVisitorId: string | null = null;

/**
 * The browser's visitor id: lasting once the shopper allowed analytics or marketing; for this tab
 * before any choice; per page after a refusal.
 */
export function getVisitorId(): string {
  if (typeof window === "undefined") return uuidv4();
  const store = idStore();
  if (store === "MEMORY") {
    pageVisitorId ??= uuidv4();
    return pageVisitorId;
  }
  try {
    if (store === "TAB") {
      const tab = window.sessionStorage.getItem(TAB_VISITOR_KEY);
      if (tab) return tab;
      const created = pageVisitorId ?? uuidv4();
      window.sessionStorage.setItem(TAB_VISITOR_KEY, created);
      pageVisitorId = null;
      return created;
    }
    const existing = window.localStorage.getItem(VISITOR_KEY);
    if (existing) return existing;
    // Consent given during the visit: keep the id the anonymous part of the visit used.
    const created = window.sessionStorage.getItem(TAB_VISITOR_KEY) ?? pageVisitorId ?? uuidv4();
    window.sessionStorage.removeItem(TAB_VISITOR_KEY);
    pageVisitorId = null;
    window.localStorage.setItem(VISITOR_KEY, created);
    return created;
  } catch {
    // Storage blocked: a per-page id, never stored.
    pageVisitorId ??= uuidv4();
    return pageVisitorId;
  }
}

/** The session id: rotated after 30 minutes without an event (shared by all tabs with consent). */
let pageSessionId: string | null = null;
/** Last event of the in-memory session (before consent): the same 30-minute rule as a stored one. */
let pageSessionLast = 0;

export function getSessionId(now = Date.now()): string {
  return sessionIdAt(now, true);
}

/**
 * The tab's session id. `touch`: an event of the shopper (the tracker) keeps the session alive; an
 * API call only reads it (rotating it, as the next event would, when it has expired), so background
 * requests never stretch a session the shopper left.
 */
function sessionIdAt(now: number, touch: boolean): string {
  if (typeof window === "undefined") return uuidv4();
  const store = idStore();
  if (store === "MEMORY") {
    // After a refusal: in memory, rotated after the same 30 idle minutes as a stored one.
    if (pageSessionId === null || now - pageSessionLast >= SESSION_IDLE_MS) pageSessionId = uuidv4();
    if (touch || pageSessionLast === 0) pageSessionLast = now;
    return pageSessionId;
  }
  try {
    // With consent the session is shared by every tab of the browser (localStorage), 30 minutes
    // rolling, as Shopify's session cookie: opening products in new tabs is one session. Before any
    // choice it stays in this tab (sessionStorage, client decision for anonymous counting).
    const shared = store === "LASTING";
    const home = shared ? window.localStorage : window.sessionStorage;
    const live = (raw: string | null): string | null => {
      if (!raw) return null;
      const saved = JSON.parse(raw) as { id?: string; last?: number };
      return saved.id && typeof saved.last === "number" && now - saved.last < SESSION_IDLE_MS ? saved.id : null;
    };
    // The shared session; else (consent just given, or a session from before it was shared) this
    // tab's own one goes on as the shared one: one session, not two.
    const current = live(home.getItem(SESSION_KEY));
    const result =
      current ??
      (shared ? live(window.sessionStorage.getItem(SESSION_KEY)) : null) ??
      (pageSessionId !== null && now - pageSessionLast < SESSION_IDLE_MS ? pageSessionId : null) ??
      uuidv4();
    pageSessionId = null;
    // An event keeps it alive; an API call only reads it (but a new or carried id is saved).
    if (touch || result !== current) home.setItem(SESSION_KEY, JSON.stringify({ id: result, last: now }));
    if (shared) window.sessionStorage.removeItem(SESSION_KEY);
    return result;
  } catch {
    return uuidv4();
  }
}

/** Headers carrying the shopper's behaviour ids on storefront API calls (backend behavior-request-identity). */
export const BEHAVIOR_VISITOR_HEADER = "x-behavior-visitor";
export const BEHAVIOR_SESSION_HEADER = "x-behavior-session";
export const BEHAVIOR_CONSENT_HEADER = "x-behavior-consent";

/**
 * The tracker's current visitor and session ids for a storefront API call, so what the server
 * observes while answering it (a search, an add to bag, a payment request) belongs to the shopper's
 * own session in the reports instead of getting random ids of its own.
 *
 * Exactly the tracker's consent rule (`trackingMode()`): with analytics consent the lasting ids and
 * GRANTED; before any choice the tab's anonymous ids and no consent state, so the server counts the
 * call anonymously in the same anonymous session as the page's own events; after a refusal (or with
 * first-party tracking off) nothing. Server-side rendering has no shopper ids and sends none.
 */
export function behaviorIdentityHeaders(now = Date.now()): Record<string, string> | null {
  if (typeof window === "undefined" || !trackingEnabled()) return null;
  const mode = trackingMode();
  if (mode === "OFF") return null;
  return {
    [BEHAVIOR_VISITOR_HEADER]: getVisitorId(),
    [BEHAVIOR_SESSION_HEADER]: sessionIdAt(now, false),
    // GRANTED, or NOT_REQUIRED (the backend honours it only where its own setting says so).
    ...(mode === "IDENTIFIED" ? { [BEHAVIOR_CONSENT_HEADER]: getTrackingConsent() } : {}),
  };
}

function cleanProperties(input: TrackProperties): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(input)) {
    if (Object.keys(out).length >= MAX_PROPERTIES) break;
    if (value === null || value === undefined) continue;
    if (typeof value === "number" && !Number.isFinite(value)) continue;
    if (typeof value === "string" && value.length > 200) continue;
    out[key] = value;
  }
  return out;
}

/**
 * First-party tracking for this website's market, from the admin switchboard (settings phase 11;
 * was NEXT_PUBLIC_TRACKING_ENABLED). Set by PlatformTracker from the site integrations.
 * - null: not known yet (the first render). Events of an analytics-consented shopper wait in
 *   memory and are NOT sent; they go out once the switch is known to be on, and are dropped if it
 *   is off.
 * - false: off (also whenever the backend cannot say: fail-closed). Nothing is queued or sent.
 */
let firstPartyTracking: boolean | null = null;

export function setFirstPartyTracking(on: boolean): void {
  firstPartyTracking = on === true;
  if (!firstPartyTracking) {
    // Switched off (or unknown → off): what was waiting is dropped, never sent.
    queue = [];
    return;
  }
  if (queue.length > 0) scheduleFlush();
}

/** Tracking must never break a page, so anything unknown simply means "off". */
function trackingEnabled(): boolean {
  return firstPartyTracking !== false;
}

export type TrackOptions = {
  /** Identical name + key inside 3 s is sent once (React re-renders, Strict Mode). */
  dedupeKey?: string;
};

/** Queue one event. Never throws and never blocks the page. Returns whether it was queued. */
export function track(
  eventName: string,
  properties: TrackProperties = {},
  options: TrackOptions = {},
): boolean {
  if (typeof window === "undefined") return false;
  // Reading the address stores nothing; it must happen before the router drops the campaign tags.
  captureLandingAcquisition();
  if (!trackingEnabled()) return false;
  // Refused analytics: nothing. Before a choice: anonymous (per-page ids, nothing stored).
  if (trackingMode() === "OFF") return false;

  const now = Date.now();
  const signature = `${eventName}|${options.dedupeKey ?? ""}`;
  const last = recentSignatures.get(signature);
  if (options.dedupeKey !== undefined && last !== undefined && now - last < DEDUPE_WINDOW_MS) {
    return false;
  }
  recentSignatures.set(signature, now);
  if (recentSignatures.size > 200) {
    for (const [key, at] of recentSignatures) {
      if (now - at > DEDUPE_WINDOW_MS) recentSignatures.delete(key);
    }
  }

  sequence += 1;
  const mode = trackingMode();
  const acquisition = acquisitionSentAs.has(mode) ? undefined : (landingAcquisition ?? undefined);
  acquisitionSentAs.add(mode);
  const event: BehaviorEventV1 = {
    contractVersion: "behavior_event_v1",
    eventId: uuidv4(),
    eventName,
    occurredAt: new Date(now).toISOString(),
    visitorId: getVisitorId(),
    sessionId: getSessionId(now),
    sequence,
    properties: cleanProperties({
      captureSource: "browser",
      ...properties,
      // A market on the shared address (`/~KWT/x`) reports `/x`: the market is its own field. The key to one
      // shopper's order, review or account stays in the browser, also when the event names its page itself.
      pagePath: pagePathWithoutKeys(
        typeof properties.pagePath === "string"
          ? properties.pagePath
          : withoutMarketSegment(window.location.pathname),
      ),
    }),
    ...(acquisition ? { acquisition } : {}),
  };
  if (mode === "ANONYMOUS") anonymousEvents.add(event);
  const token = getAccessToken();
  if (token) eventShopper.set(event, tokenCustomer(token));
  queue.push(event);
  if (queue.length > MAX_QUEUE) queue = queue.slice(queue.length - MAX_QUEUE);
  bindListeners();
  // A page being left sends at once: a timer would never fire. Core Web Vitals (CLS, INP, a late
  // LCP) are handed over exactly then, often after this tracker's own "hidden" flush has run.
  if (pageHidden()) void flushNow();
  else scheduleFlush();
  return true;
}

/** The page is hidden: being left, closed, or put in the background (it may never come back). */
function pageHidden(): boolean {
  return typeof document !== "undefined" && document.visibilityState === "hidden";
}

function scheduleFlush(): void {
  if (flushTimer !== null) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushNow();
  }, FLUSH_DELAY_MS);
}

function bindListeners(): void {
  if (listenersBound || typeof document === "undefined") return;
  listenersBound = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flushNow();
  });
  window.addEventListener("pagehide", () => {
    // Some browsers still call the page visible here.
    void flushNow(true);
  });
}

/**
 * Whether what is queued may be sent now: the switch is on and analytics was not refused. Checked at
 * send time, as either may have changed since the events were queued (the banner, another tab). When
 * they may never be sent they are dropped; while the switch is not known yet they wait.
 */
function maySendQueue(): boolean {
  if (firstPartyTracking === null) return false;
  if (firstPartyTracking && trackingMode() !== "OFF") return true;
  queue = [];
  return false;
}

/** `work`'s answer, or `fallback` when it takes longer than a send may wait for the session. */
function withinSessionWait<T>(work: Promise<T>, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), SESSION_WAIT_MS);
    const finish = (value: T) => {
      clearTimeout(timer);
      resolve(value);
    };
    work.then(finish, () => finish(fallback));
  });
}

/**
 * Send everything queued, in batches. Failed batches are put back (bounded) and retried later.
 * `leaving`: the page may not come back, so nothing is waited for.
 */
export async function flushNow(leaving = pageHidden()): Promise<void> {
  if (flushTimer !== null) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (!maySendQueue() || queue.length === 0) return;
  if (!leaving) {
    // A new page has no access token until its session is restored: a signed-in shopper's first events
    // would arrive as nobody's. They stay queued meanwhile, so a page left now still sends them.
    sessionRestored ??= withinSessionWait(awaitSessionReady(), undefined);
    await sessionRestored;
    if (!maySendQueue()) return;
  }
  // A batch holds events of one kind (anonymous, recorded before a choice, or with consent) and of
  // one shopper at most.
  const nextBatch = () => {
    const anonymous = anonymousEvents.has(queue[0]);
    let shopper: string | undefined;
    let size = 0;
    while (size < queue.length && size < BATCH_SIZE && anonymousEvents.has(queue[size]) === anonymous) {
      const owner = eventShopper.get(queue[size]);
      if (owner && shopper && owner !== shopper) break;
      shopper ??= owner;
      size += 1;
    }
    return { batch: queue.splice(0, size), anonymous };
  };
  if (leaving || pageHidden()) {
    // Leaving the page: every batch starts now (keepalive), none waits for another's answer, which
    // an unloading page never gets. What fails is kept for a page that comes back (bfcache).
    const batches: Array<{ batch: BehaviorEventV1[]; anonymous: boolean }> = [];
    while (queue.length > 0) batches.push(nextBatch());
    const outcomes = await Promise.all(batches.map(({ batch, anonymous }) => sendBatch(batch, anonymous)));
    const failed = batches.filter((_, i) => outcomes[i] === "retry").flatMap(({ batch }) => batch);
    if (failed.length > 0) {
      queue = [...failed, ...queue].slice(-MAX_QUEUE);
      scheduleFlush();
    }
    return;
  }
  while (queue.length > 0) {
    const { batch, anonymous } = nextBatch();
    const outcome = await sendBatch(batch, anonymous);
    if (outcome === "retry") {
      queue = [...batch, ...queue].slice(-MAX_QUEUE);
      scheduleFlush();
      return;
    }
  }
}

/**
 * The consent field is sent only when the shopper made a choice, and never for events recorded before
 * it (`anonymous`). Omitting it lets the backend apply the market's policy: stored when consent is not
 * required; otherwise counted anonymously (visitor id for one store day, no customer) or dropped, as
 * the market's "without consent" setting says.
 */
export function requestBody(
  events: BehaviorEventV1[],
  anonymous = false,
): {
  events: BehaviorEventV1[];
  consentStatus?: TrackingConsent;
} {
  const consent = getTrackingConsent();
  return anonymous || consent === "UNKNOWN" ? { events } : { events, consentStatus: consent };
}

/** The access token a batch may go with: the signed-in shopper's, unless its events are another's. */
function tokenForBatch(events: BehaviorEventV1[]): string | null {
  const token = getAccessToken();
  if (!token || token === refusedToken) return null;
  const customer = tokenCustomer(token);
  return events.every((event) => (eventShopper.get(event) ?? customer) === customer) ? token : null;
}

/**
 * The token to send again with after the backend refused `token` (expired): the refreshed one, from
 * the session's one refresh, or none when it could not be refreshed or belongs to someone else now.
 * The tracker never ends the session itself; the shopper's next API call does that.
 */
async function tokenAfterRefusal(events: BehaviorEventV1[], token: string): Promise<string | null> {
  // Unless another call or tab has refreshed it already.
  if (getAccessToken() === token) {
    const outcome = await withinSessionWait(refreshAccessToken(), "unreachable");
    if (outcome === "rejected") refusedToken = token;
  }
  const next = tokenForBatch(events);
  return next === token ? null : next;
}

async function postBatch(events: BehaviorEventV1[], anonymous: boolean, token: string | null): Promise<Response> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const host = await resolveStorefrontHost();
  if (host) headers["x-storefront-host"] = host;
  const query = storefrontContextQuery();
  return fetch(`${env.apiBaseUrl}/storefront/analytics/events${query ? `?${query}` : ""}`, {
    method: "POST",
    headers,
    keepalive: true,
    body: JSON.stringify(requestBody(events, anonymous)),
  });
}

async function sendBatch(events: BehaviorEventV1[], anonymous: boolean): Promise<"sent" | "retry"> {
  try {
    const token = tokenForBatch(events);
    if (token) {
      // From here on theirs, also when the batch has to be sent again.
      const customer = tokenCustomer(token);
      for (const event of events) eventShopper.set(event, customer);
    }
    let response = await postBatch(events, anonymous, token);
    if (response.status === 401 && token) {
      const next = await tokenAfterRefusal(events, token);
      // Analytics refused, or tracking switched off, while the session was refreshed: dropped.
      if (!maySendQueue()) return "sent";
      response = await postBatch(events, anonymous, next);
    }
    // 4xx means the batch is invalid or refused; retrying cannot help.
    if (response.status >= 500) return "retry";
    return "sent";
  } catch {
    return "retry";
  }
}

export function resetTrackerForTests(): void {
  firstPartyTracking = null;
  pageVisitorId = null;
  pageSessionId = null;
  pageSessionLast = 0;
  // A fresh page: read the test's address again.
  landingAcquisition = undefined;
  acquisitionSentAs.clear();
  sessionRestored = null;
  refusedToken = null;
  captureLandingAcquisition();
  queue = [];
  sequence = 0;
  recentSignatures.clear();
  if (flushTimer !== null) clearTimeout(flushTimer);
  flushTimer = null;
}

export function queuedEventsForTests(): readonly BehaviorEventV1[] {
  return queue;
}
