import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  loadPaymobPixel,
  PAYMOB_PIXEL_INTEGRITY,
  PAYMOB_PIXEL_SRC,
  PAYMOB_PIXEL_VERSION,
  resetPaymobPixel,
} from "./paymobPixel";

const tag = () => document.querySelector<HTMLScriptElement>("script[data-paymob-pixel]");

describe("Paymob Pixel script (D217)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    tag()?.remove();
    delete (window as { Pixel?: unknown }).Pixel;
  });

  it("comes from our own site, pinned and integrity-checked, added once", () => {
    loadPaymobPixel().promise.catch(() => undefined);
    loadPaymobPixel().promise.catch(() => undefined);
    const scripts = document.querySelectorAll("script[data-paymob-pixel]");
    expect(scripts).toHaveLength(1);
    expect(PAYMOB_PIXEL_SRC).toBe(`/assets/payments/paymob-pixel/${PAYMOB_PIXEL_VERSION}/main.js`);
    expect(tag()?.getAttribute("src")).toBe(PAYMOB_PIXEL_SRC);
    expect(tag()?.integrity).toBe(PAYMOB_PIXEL_INTEGRITY);
  });

  it("has no deadline: a download that takes minutes still resolves", async () => {
    let settled = "pending";
    loadPaymobPixel().promise.then(
      () => (settled = "resolved"),
      () => (settled = "rejected"),
    );
    vi.advanceTimersByTime(120_000);
    await Promise.resolve();
    expect(settled).toBe("pending");

    (window as { Pixel?: unknown }).Pixel = class {};
    tag()?.dispatchEvent(new Event("load"));
    await Promise.resolve();
    expect(settled).toBe("resolved");
  });

  it("fails when the script cannot load, and Try again adds it afresh", async () => {
    const first = loadPaymobPixel().promise;
    const before = tag();
    before?.dispatchEvent(new Event("error"));
    await expect(first).rejects.toThrow("Paymob Pixel did not load");
    // A later load of the same failed tag fails at once instead of waiting forever.
    await expect(loadPaymobPixel().promise).rejects.toThrow();

    resetPaymobPixel();
    loadPaymobPixel().promise.catch(() => undefined);
    expect(tag()).not.toBe(before);
    expect(tag()?.dataset.paymobPixel).toBe("loading");
  });

  it("a load already finished resolves at once for a later card form", async () => {
    loadPaymobPixel().promise.catch(() => undefined);
    (window as { Pixel?: unknown }).Pixel = class {};
    tag()?.dispatchEvent(new Event("load"));
    await expect(loadPaymobPixel().promise).resolves.toBeUndefined();
  });

  it("the file we serve is Paymob's, byte for byte (its hash is the pinned integrity)", () => {
    const file = path.resolve(__dirname, "../../../../public", PAYMOB_PIXEL_SRC.replace(/^\//, ""));
    const hash = `sha384-${createHash("sha384").update(readFileSync(file)).digest("base64")}`;
    expect(hash).toBe(PAYMOB_PIXEL_INTEGRITY);
  });
});

/** Every source file under src (no tests). */
function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sources(full);
    return /\.tsx?$/.test(entry.name) && !/\.(spec|test)\./.test(entry.name) ? [full] : [];
  });
}

describe("every Paymob card form hides Paymob's own logo (D201)", () => {
  it("passes showPaymobLogo: false wherever Pixel is started", () => {
    const src = path.resolve(__dirname, "../../..");
    const starts = sources(src).flatMap((file) => {
      const text = readFileSync(file, "utf8");
      return [...text.matchAll(/new window\.Pixel\(\{([\s\S]*?)\}\);/g)].map((match) => ({
        file: path.relative(src, file),
        hidesLogo: /showPaymobLogo:\s*false/.test(match[1]),
      }));
    });
    expect(starts.length).toBeGreaterThanOrEqual(2);
    expect(starts.filter((start) => !start.hidesLogo)).toEqual([]);
  });
});

