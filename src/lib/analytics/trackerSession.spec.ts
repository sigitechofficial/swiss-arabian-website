import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetConsentCacheForTests } from "@/lib/consent/consent";
import { sessionCookieNamesForHost } from "@/lib/auth/sessionCookies";
import { refreshAccessToken, resetSessionRestoreForTests } from "@/lib/auth/sessionRefresh";
import { clearTokens, getAccessToken, resetSessionForTests, setSignedIn } from "@/lib/auth/token";
import {
  flushNow,
  queuedEventsForTests,
  resetTrackerForTests,
  setFirstPartyTracking,
  setTrackingConsent,
  track,
} from "./tracker";

/** Whose the events are: the real token store and the session's one refresh, only the network is faked. */

const jwt = (sub: string, n = 1) => `h.${btoa(JSON.stringify({ sub, n })).replace(/=+$/, "")}.s`;
const signedInCookie = () => sessionCookieNamesForHost(window.location.host).signedIn;

type Sent = { bearer: string | null; names: string[]; ids: string[]; keepalive: boolean | undefined };
let sent: Sent[] = [];
let refreshes = 0;
/** The refresh route's answer. */
let refresh: () => Promise<Response> | Response;
/** Access tokens the events endpoint refuses as expired. */
let expired: Set<string>;
let eventsStatus: number;

const newToken = (token: string) =>
  new Response(JSON.stringify({ success: true, data: { token: { accessToken: token } } }), { status: 200 });

function setVisibility(value: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => value });
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  sessionStorage.clear();
  clearTokens();
  resetSessionForTests();
  resetSessionRestoreForTests();
  resetTrackerForTests();
  resetConsentCacheForTests();
  setTrackingConsent("granted");
  setFirstPartyTracking(true);
  sent = [];
  refreshes = 0;
  expired = new Set();
  eventsStatus = 202;
  refresh = () => new Response("{}", { status: 401 });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      if (String(url).endsWith("/storefront/auth/refresh")) {
        refreshes += 1;
        return refresh();
      }
      const bearer = new Headers(init.headers).get("authorization")?.replace("Bearer ", "") ?? null;
      const { events } = JSON.parse(String(init.body)) as { events: { eventName: string; eventId: string }[] };
      sent.push({ bearer, names: events.map((e) => e.eventName), ids: events.map((e) => e.eventId), keepalive: init.keepalive });
      return new Response("{}", { status: bearer && expired.has(bearer) ? 401 : eventsStatus });
    }),
  );
});

afterEach(() => {
  setVisibility("visible");
  clearTokens();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("a new page: the first events wait for the session to be restored", () => {
  beforeEach(() => {
    document.cookie = `${signedInCookie()}=1; path=/`;
  });

  it("a signed-in shopper's first events go with the restored token, through the one refresh", async () => {
    let restore: (response: Response) => void = () => undefined;
    refresh = () => new Promise<Response>((resolve) => (restore = resolve));
    // The session bootstrap (AuthSessionProvider) has started the restore.
    void refreshAccessToken();
    track("page_viewed");
    await vi.advanceTimersByTimeAsync(2_500);
    expect(sent).toEqual([]);
    expect(queuedEventsForTests()).toHaveLength(1);
    restore(newToken(jwt("c1")));
    await vi.advanceTimersByTimeAsync(0);
    expect(sent.map((s) => [s.bearer, s.names])).toEqual([[jwt("c1"), ["page_viewed"]]]);
    expect(refreshes).toBe(1);
  });

  it("a restore that hangs holds them a few seconds at most, and only once", async () => {
    refresh = () => new Promise<Response>(() => undefined);
    track("page_viewed");
    await vi.advanceTimersByTimeAsync(5_000);
    expect(sent.map((s) => s.bearer)).toEqual([null]);
    track("cart_viewed");
    await vi.advanceTimersByTimeAsync(2_000);
    expect(sent).toHaveLength(2);
  });

  it.each([
    ["refused", () => new Response("{}", { status: 401 })],
    ["failing", () => new Response("{}", { status: 503 })],
    ["not reached", () => Promise.reject(new TypeError("Failed to fetch"))],
  ])("a restore that is %s sends them without a token", async (_how, answer) => {
    refresh = answer;
    track("page_viewed");
    await vi.advanceTimersByTimeAsync(2_000);
    expect(sent.map((s) => [s.bearer, s.names])).toEqual([[null, ["page_viewed"]]]);
  });

  it.each(["visibilitychange", "pagehide"])("a page left during the restore sends at once (%s)", async (how) => {
    refresh = () => new Promise<Response>(() => undefined);
    track("page_viewed");
    await vi.advanceTimersByTimeAsync(2_000);
    expect(sent).toEqual([]);
    if (how === "visibilitychange") {
      setVisibility("hidden");
      document.dispatchEvent(new Event("visibilitychange"));
    } else {
      window.dispatchEvent(new Event("pagehide"));
    }
    await vi.advanceTimersByTimeAsync(0);
    expect(sent).toMatchObject([{ names: ["page_viewed"], keepalive: true }]);
    // The send that was waiting finds nothing left: no event goes twice.
    await vi.advanceTimersByTimeAsync(10_000);
    expect(sent).toHaveLength(1);
  });

  it("analytics refused during the wait: nothing is sent", async () => {
    refresh = () => new Promise<Response>(() => undefined);
    track("page_viewed");
    await vi.advanceTimersByTimeAsync(2_000);
    setTrackingConsent("denied");
    await vi.advanceTimersByTimeAsync(10_000);
    expect(sent).toEqual([]);
  });
});

it("a guest's events do not wait and refresh nothing", async () => {
  track("page_viewed");
  await flushNow();
  expect(sent.map((s) => s.bearer)).toEqual([null]);
  expect(refreshes).toBe(0);
});

describe("an expired sign-in (401)", () => {
  const old = jwt("c1", 1);
  const fresh = jwt("c1", 2);
  beforeEach(() => {
    setSignedIn(old);
    expired.add(old);
  });

  it("refreshes once and sends the same events again once", async () => {
    refresh = () => newToken(fresh);
    track("search_results_viewed");
    await flushNow();
    expect(sent.map((s) => s.bearer)).toEqual([old, fresh]);
    expect(sent[1].ids).toEqual(sent[0].ids);
    expect(refreshes).toBe(1);
    track("page_viewed");
    await flushNow();
    expect(sent.at(-1)?.bearer).toBe(fresh);
    expect(refreshes).toBe(1);
  });

  it("still refused after the refresh: given up, no loop", async () => {
    expired.add(fresh);
    refresh = () => newToken(fresh);
    track("page_viewed");
    await flushNow();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(sent.map((s) => s.bearer)).toEqual([old, fresh]);
    expect(queuedEventsForTests()).toHaveLength(0);
  });

  it("a refused refresh: counted without a token, not tried again, and the session is left to the app", async () => {
    track("page_viewed");
    await flushNow();
    expect(sent.map((s) => s.bearer)).toEqual([old, null]);
    expect(getAccessToken()).toBe(old);
    track("cart_viewed");
    await flushNow();
    expect(sent.map((s) => s.bearer)).toEqual([old, null, null]);
    expect(refreshes).toBe(1);
  });

  it.each([
    ["not reached", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["hanging", () => new Promise<Response>(() => undefined)],
  ])("a refresh that is %s: sent once without a token", async (_how, answer) => {
    refresh = answer;
    track("page_viewed");
    await vi.advanceTimersByTimeAsync(6_000);
    expect(sent.map((s) => s.bearer)).toEqual([old, null]);
  });

  it("leaving with several batches: one refresh, every event sent again", async () => {
    refresh = () => newToken(fresh);
    for (let i = 0; i < 45; i += 1) track("scroll_depth_reached", { n: i });
    setVisibility("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(0);
    expect(refreshes).toBe(1);
    expect(sent.filter((s) => s.bearer === old)).toHaveLength(3);
    expect(sent.filter((s) => s.bearer === fresh).flatMap((s) => s.ids)).toHaveLength(45);
  });

  it("someone else signed in meanwhile (another tab): not sent as them", async () => {
    refresh = () => newToken(jwt("c2"));
    track("page_viewed");
    await flushNow();
    expect(sent.map((s) => s.bearer)).toEqual([old, null]);
  });

  it("analytics refused during the refresh: not sent again", async () => {
    refresh = () => {
      setTrackingConsent("denied");
      return newToken(fresh);
    };
    track("page_viewed");
    await flushNow();
    expect(sent.map((s) => s.bearer)).toEqual([old]);
  });

  it("any other refusal is final, as before", async () => {
    expired.clear();
    eventsStatus = 403;
    track("page_viewed");
    await flushNow();
    expect(sent).toHaveLength(1);
    expect(refreshes).toBe(0);
  });
});

describe("two shoppers on one device", () => {
  it("events of the first are not sent as the second", async () => {
    setSignedIn(jwt("c1"));
    track("search_results_viewed");
    clearTokens();
    setSignedIn(jwt("c2"));
    track("page_viewed");
    await flushNow();
    expect(sent.map((s) => [s.bearer, s.names])).toEqual([
      [null, ["search_results_viewed"]],
      [jwt("c2"), ["page_viewed"]],
    ]);
  });

  it("a guest's events of the visit go with the shopper who then signs in, as before", async () => {
    track("page_viewed");
    setSignedIn(jwt("c1"));
    track("cart_viewed");
    await flushNow();
    expect(sent.map((s) => [s.bearer, s.names])).toEqual([[jwt("c1"), ["page_viewed", "cart_viewed"]]]);
  });

  it("a batch the server could not take from the first is not retried as the second", async () => {
    track("page_viewed");
    setSignedIn(jwt("c1"));
    eventsStatus = 503;
    await flushNow();
    eventsStatus = 202;
    clearTokens();
    setSignedIn(jwt("c2"));
    await flushNow();
    expect(sent.map((s) => s.bearer)).toEqual([jwt("c1"), null]);
  });
});
