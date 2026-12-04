import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchAssistantEnabled, sendAssistantMessage } from "./assistant.service";

const apiGet = vi.hoisted(() => vi.fn());
const apiPost = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args),
  apiDelete: vi.fn(),
}));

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

  it("anything but an explicit on, or a failure, means off", async () => {
    apiGet.mockResolvedValue({});
    await expect(fetchAssistantEnabled("QTR")).resolves.toBe(false);
    apiGet.mockImplementation(() => Promise.reject(new Error("down")));
    await expect(fetchAssistantEnabled("QTR")).resolves.toBe(false);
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
