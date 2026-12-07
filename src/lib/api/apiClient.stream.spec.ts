import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./storefrontHost", () => ({ resolveStorefrontHost: async () => "shop.test" }));
vi.mock("@/lib/analytics/tracker", () => ({ behaviorIdentityHeaders: () => ({}) }));
const tokens = vi.hoisted(() => ({ access: null as string | null, refresh: null as string | null, generation: 0 }));
// The refresh token is the website's httpOnly cookie (UAE-G369): `refresh` stands for that cookie.
vi.mock("@/lib/auth/token", () => ({
  getAccessToken: () => tokens.access,
  hasStoredSession: () => Boolean(tokens.access || tokens.refresh),
  accessTokenGeneration: () => tokens.generation,
  legacyRefreshToken: () => null,
  removeLegacyTokens: () => undefined,
  setAccessToken: (access: string) => {
    tokens.access = access;
    tokens.generation += 1;
  },
}));
vi.mock("@/lib/auth/endSession", () => ({ endSession: vi.fn() }));

import { apiPostStream } from "./apiClient";
import { ApiClientError, isAbortError } from "./apiError";

/** A response whose body arrives in the given pieces (split anywhere, as the network does). */
function streamed(pieces: string[], contentType = "text/event-stream; charset=utf-8", status = 200) {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const piece of pieces) controller.enqueue(encoder.encode(piece));
      controller.close();
    },
  });
  return new Response(body, { status, headers: { "content-type": contentType } });
}

/** A response that sends the given pieces and then stays open until the request is cancelled. */
function openStream(pieces: string[], signal?: AbortSignal | null) {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const piece of pieces) controller.enqueue(encoder.encode(piece));
      // Like a real fetch: cancelling the request errors the body.
      signal?.addEventListener("abort", () => controller.error(signal.reason));
    },
  });
  return new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } });
}

afterEach(() => {
  vi.unstubAllGlobals();
  tokens.access = null;
  tokens.refresh = null;
});

describe("apiPostStream", () => {
  it("reads each event in order, even when an event is split across pieces", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        streamed([
          'event: draft\ndata: {"reply":{"te',
          'xt":"first"}}\n\n: keep-alive\n\nevent: final\n',
          'data: {"reply":{"text":"final"}}\n\n',
        ]),
      ),
    );
    const events: Array<[string, unknown]> = [];
    await apiPostStream("/x", { a: 1 }, (event, data) => events.push([event, data]));
    expect(events).toEqual([
      ["draft", { reply: { text: "first" } }],
      ["final", { reply: { text: "final" } }],
    ]);
  });

  it("a JSON error before the stream starts throws like any API call", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        streamed(
          ['{"success":false,"error":{"code":"RATE_LIMITED","message":"Slow down"}}'],
          "application/json",
          429,
        ),
      ),
    );
    const error = await apiPostStream("/x", {}, () => undefined).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiClientError);
    expect((error as ApiClientError).status).toBe(429);
  });

  it("skips keep-alive comments wherever they come, with LF, CRLF or CR line ends, even split mid-line", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        streamed([
          ": keep-alive\n\n",
          ": keep-alive\r\n\r",
          '\nevent: text\r\n: a comment inside an event\r\ndata: {"text":"One. "}\r',
          "\n\r\n:keep-alive\r\r",
          'event: text\rdata:{"text":"Two."}\r\r',
          ": keep-alive\n\n:\n\n",
          'event: final\ndata: {"reply":{"text":"done"}}\n\n',
          ": keep-alive\n\n",
        ]),
      ),
    );
    const events: Array<[string, unknown]> = [];
    await apiPostStream("/x", {}, (event, data) => events.push([event, data]));
    expect(events).toEqual([
      ["text", { text: "One. " }],
      ["text", { text: "Two." }],
      ["final", { reply: { text: "done" } }],
    ]);
  });

  it("passes on reset, with its data or none", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        streamed(['event: text\ndata: {"text":"A"}\n\nevent: reset\ndata: {}\n\n', "event: reset\n\n: keep-alive\n\n"]),
      ),
    );
    const events: Array<[string, unknown]> = [];
    await apiPostStream("/x", {}, (event, data) => events.push([event, data]));
    expect(events).toEqual([
      ["text", { text: "A" }],
      ["reset", {}],
      ["reset", {}],
    ]);
  });

  it("gives the AbortSignal to fetch, and a cancelled stream rejects as an abort with no further events", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
      openStream(['event: draft\ndata: {"reply":{"text":"d"}}\n\nevent: text\ndata: {"text":"never"}\n\n'], init?.signal),
    );
    vi.stubGlobal("fetch", fetchMock);
    const events: string[] = [];
    const error = await apiPostStream(
      "/x",
      {},
      (event) => {
        events.push(event);
        if (event === "draft") controller.abort();
      },
      { signal: controller.signal },
    ).catch((e: unknown) => e);
    expect(fetchMock.mock.calls[0][1]?.signal).toBe(controller.signal);
    expect(isAbortError(error)).toBe(true);
    expect(error).not.toBeInstanceOf(ApiClientError);
    expect(events).toEqual(["draft"]);
  });

  it("stops reading when cancelled even if the body ignores the signal", async () => {
    const controller = new AbortController();
    // The body never ends and does not watch the signal itself.
    vi.stubGlobal("fetch", vi.fn(async () => openStream([": keep-alive\n\n"])));
    const reading = apiPostStream("/x", {}, () => undefined, { signal: controller.signal });
    setTimeout(() => controller.abort(), 0);
    const error = await reading.catch((e: unknown) => e);
    expect(isAbortError(error)).toBe(true);
  });

  it("a signal aborted before reading starts stops at once (no event read)", async () => {
    const controller = new AbortController();
    const events: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        // Aborted between the response and the reader: the listener is added too late to hear it.
        const res = openStream(['event: draft\ndata: {"x":1}\n\n']);
        controller.abort();
        return res;
      }),
    );
    const error = await apiPostStream("/x", {}, (event) => events.push(event), {
      signal: controller.signal,
    }).catch((e: unknown) => e);
    expect(isAbortError(error)).toBe(true);
    expect(events).toEqual([]);
  });

  it("any failure while reading releases the stream (a handler that throws, not only an abort)", async () => {
    const cancel = vi.fn();
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(encoder.encode('event: draft\ndata: {"x":1}\n\n'));
      },
      cancel,
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } })),
    );
    const error = await apiPostStream("/x", {}, () => {
      throw new Error("handler failed");
    }).catch((e: unknown) => e);
    expect((error as Error).message).toBe("handler failed");
    expect(cancel).toHaveBeenCalled();
  });

  it("keeps the AbortSignal on the retry after a session refresh", async () => {
    tokens.access = "old";
    tokens.refresh = "refresh-1";
    const controller = new AbortController();
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/storefront/auth/refresh")) {
        return new Response(JSON.stringify({ success: true, data: { accessToken: "new" } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (new Headers(init?.headers).get("Authorization") === "Bearer old") {
        return new Response(JSON.stringify({ success: false, error: { code: "UNAUTHORIZED" } }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }
      return streamed(['event: final\ndata: {"ok":true}\n\n']);
    });
    vi.stubGlobal("fetch", fetchMock);
    const events: string[] = [];
    await apiPostStream("/x", {}, (event) => events.push(event), { signal: controller.signal });
    expect(events).toEqual(["final"]);
    const streamCalls = fetchMock.mock.calls.filter(([url]) => !url.endsWith("/storefront/auth/refresh"));
    expect(streamCalls).toHaveLength(2);
    for (const [, init] of streamCalls) expect(init?.signal).toBe(controller.signal);
  });

  it("a request cancelled during the session refresh is not sent again", async () => {
    tokens.access = "old";
    tokens.refresh = "refresh-1";
    const controller = new AbortController();
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      init?.signal?.throwIfAborted();
      if (url.endsWith("/storefront/auth/refresh")) {
        controller.abort();
        return new Response(JSON.stringify({ success: true, data: { accessToken: "new" } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ success: false }), { status: 401, headers: { "content-type": "application/json" } });
    });
    vi.stubGlobal("fetch", fetchMock);
    const error = await apiPostStream("/x", {}, () => undefined, { signal: controller.signal }).catch((e: unknown) => e);
    expect(isAbortError(error)).toBe(true);
  });
});
