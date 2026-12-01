import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./storefrontHost", () => ({ resolveStorefrontHost: async () => "shop.test" }));
vi.mock("@/lib/analytics/tracker", () => ({ behaviorIdentityHeaders: () => ({}) }));

import { apiPostStream } from "./apiClient";
import { ApiClientError } from "./apiError";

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

afterEach(() => vi.unstubAllGlobals());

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
});
