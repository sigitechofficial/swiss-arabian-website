import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchAssistantEnabled, sendAssistantMessage, sendAssistantMessageStreamed } from "./assistant.service";

const apiGet = vi.hoisted(() => vi.fn());
const apiPost = vi.hoisted(() => vi.fn());
const apiPostStream = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args),
  apiPut: vi.fn(),
  apiDelete: vi.fn(),
  apiPostStream: (...args: unknown[]) => apiPostStream(...args),
}));

type OnEvent = (event: string, data: unknown) => void;

/** The streamed answer: products first, the wording sentence by sentence, then the answer to keep. */
describe("sendAssistantMessageStreamed", () => {
  beforeEach(() => {
    apiPostStream.mockReset();
  });

  const final = { conversationId: null, lang: "en", reply: { text: "Final.", cards: [] } };

  it("passes the AbortSignal to the request and never sends the callbacks", async () => {
    apiPostStream.mockImplementation(async (_path: string, _body: unknown, onEvent: OnEvent) => onEvent("final", final));
    const controller = new AbortController();
    await sendAssistantMessageStreamed({ message: "hi", zoneCode: "UAE", locale: "en", signal: controller.signal });
    const [path, body, , options] = apiPostStream.mock.calls[0];
    expect(path).toBe("/storefront/assistant/chat/stream");
    expect(body).toEqual({ message: "hi", zoneCode: "UAE", locale: "en" });
    expect(options.signal).toBe(controller.signal);
  });

  it("turns reset into onReset, between the sentences, and keeps the final answer", async () => {
    apiPostStream.mockImplementation(async (_path: string, _body: unknown, onEvent: OnEvent) => {
      onEvent("draft", { reply: { text: "Ours.", cards: [] } });
      onEvent("text", { text: "First try. " });
      onEvent("reset", {});
      onEvent("text", { text: "Second try." });
      onEvent("final", final);
    });
    const calls: string[] = [];
    const result = await sendAssistantMessageStreamed({
      message: "hi",
      zoneCode: "UAE",
      locale: "en",
      onDraft: () => calls.push("draft"),
      onText: (sentence) => calls.push(`text:${sentence}`),
      onReset: () => calls.push("reset"),
    });
    expect(calls).toEqual(["draft", "text:First try. ", "reset", "text:Second try."]);
    expect(result).toEqual(final);
  });

  it("a cancelled request rejects with the abort, not as a failed answer", async () => {
    const abort = new DOMException("Aborted", "AbortError");
    apiPostStream.mockRejectedValue(abort);
    await expect(sendAssistantMessageStreamed({ message: "hi", zoneCode: "UAE", locale: "en" })).rejects.toBe(abort);
  });
});

/** The assistant is on or off per brand + market in the admin: the website asks per market. */
describe("fetchAssistantEnabled", () => {
  beforeEach(() => {
    apiGet.mockReset();
  });

  it("asks the backend for this market", async () => {
    apiGet.mockResolvedValue({ enabled: true });
    await expect(fetchAssistantEnabled("URD1")).resolves.toBe(true);
    expect(apiGet).toHaveBeenCalledWith("/storefront/assistant/status?zoneCode=URD1");
  });

  it("anything but an explicit on means off; a failure is no answer", async () => {
    apiGet.mockResolvedValue({});
    await expect(fetchAssistantEnabled("QTR")).resolves.toBe(false);
    apiGet.mockImplementation(() => Promise.reject(new Error("down")));
    await expect(fetchAssistantEnabled("QTR")).resolves.toBeNull();
  });
});

/** G84: a tap on the chat's own button says so; typed text does not. */
describe("sendAssistantMessage", () => {
  beforeEach(() => {
    apiPost.mockReset();
    apiPost.mockResolvedValue({ conversationId: null, lang: "en", reply: {} });
  });

  it("marks a tapped button", async () => {
    await sendAssistantMessage({ message: "Bestsellers", zoneCode: "UAE", locale: "en", tapped: true });
    expect(apiPost.mock.calls[0][1]).toEqual({ message: "Bestsellers", zoneCode: "UAE", locale: "en", tapped: true });
  });

  it("sends typed text without the mark", async () => {
    await sendAssistantMessage({ message: "bestsellers?", zoneCode: "UAE", locale: "en" });
    expect(apiPost.mock.calls[0][1]).toEqual({ message: "bestsellers?", zoneCode: "UAE", locale: "en" });
  });
});
