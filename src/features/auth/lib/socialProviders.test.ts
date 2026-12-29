import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { appleLocale, isInsideAnotherApp } from "./socialProviders";

const append = HTMLHeadElement.prototype.append;
let loads: "ok" | "blocked" | "silent" = "ok";
const added: HTMLScriptElement[] = [];
const google = { initialize: vi.fn(), renderButton: vi.fn() };

beforeEach(() => {
  vi.resetModules();
  added.length = 0;
  google.initialize.mockReset();
  google.renderButton.mockReset();
  Object.assign(window, { google: { accounts: { id: google } } });
  HTMLHeadElement.prototype.append = function (...nodes) {
    append.apply(this, nodes);
    for (const node of nodes as HTMLScriptElement[]) {
      added.push(node);
      const mode = loads;
      if (mode !== "silent") queueMicrotask(() => (mode === "ok" ? node.onload : node.onerror)?.call(node, new Event(mode) as never));
    }
  };
});
afterEach(() => {
  HTMLHeadElement.prototype.append = append;
  vi.useRealTimers();
});

async function draw() {
  const { drawProviderButton } = await import("./socialProviders");
  const host = document.createElement("div");
  const options = { host, clientId: "made-up", nonce: "n", locale: "ar", onAnswer: vi.fn() };
  return { options, draw: () => drawProviderButton.google(options) };
}

describe("the providers' scripts", () => {
  it("a blocked script is reported, removed, and can be tried again", async () => {
    loads = "blocked";
    const button = await draw();
    await expect(button.draw()).rejects.toThrow();
    expect(document.head.contains(added[0]!)).toBe(false);
    loads = "ok";
    await button.draw();
    expect(added).toHaveLength(2);
    expect(google.renderButton).toHaveBeenCalledTimes(1);
  });

  it("a script that never answers is given up", async () => {
    vi.useFakeTimers();
    loads = "silent";
    const outcome = expect((await draw()).draw()).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(10_000);
    await outcome;
  });

  it("is loaded once, says the page's language, and a removed button answers no more", async () => {
    loads = "ok";
    const { draw: drawIt, options } = await draw();
    (await drawIt()).remove();
    google.initialize.mock.calls[0]![0].callback({ credential: "late" });
    expect(options.onAnswer).not.toHaveBeenCalled();
    await drawIt();
    expect(added).toHaveLength(1);
    expect(google.renderButton.mock.calls[0]![1]).toMatchObject({ locale: "ar", text: "continue_with", width: 375 });
  });
});

it("Apple's file for the page's language; one it does not have reads English", () => {
  expect(["en", "ar", "ar-AE", "fr", "fr-CA", "xx"].map(appleLocale)).toEqual(["en_US", "ar_SA", "ar_SA", "fr_FR", "fr_CA", "en_US"]);
});

it("knows a page opened inside another app from a real browser", () => {
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
  expect(isInsideAnotherApp(`${iphone} Mobile/15E148 Instagram 350.0`)).toBe(true);
  expect(isInsideAnotherApp("Mozilla/5.0 (Linux; Android 14; SM-S911B; wv) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36")).toBe(true);
  expect(isInsideAnotherApp(`${iphone} Version/18.1 Mobile/15E148 Safari/604.1`)).toBe(false);
  expect(isInsideAnotherApp(`${iphone} CriOS/131.0 Mobile/15E148 Safari/604.1`)).toBe(false);
  expect(isInsideAnotherApp("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36")).toBe(false);
});
