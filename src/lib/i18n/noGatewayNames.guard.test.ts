import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * D201 (owner, 2026-12-14): shoppers see how they pay ("Credit or debit card", "Apple Pay"), never
 * which gateway takes the payment. Every shopper text of both brands, in every language, is kept
 * free of gateway names. Tabby and Tamara are payment methods shoppers choose, not gateways, so
 * they may be named.
 */
const GATEWAYS = /\b(stripe|paymob|telr|amwal)\b/i;

function messageFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return messageFiles(path);
    return entry.name.endsWith(".json") ? [path] : [];
  });
}

function texts(value: unknown, path: string, out: Array<[string, string]>): void {
  if (typeof value === "string") out.push([path, value]);
  else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) texts(child, path ? `${path}.${key}` : key, out);
  }
}

describe("shopper texts never name a payment gateway (D201)", () => {
  const files = [
    ...messageFiles(join(process.cwd(), "src/messages")),
    ...messageFiles(join(process.cwd(), "src/brands/sapil/i18n/messages")),
  ];

  it("finds the message files", () => {
    expect(files.length).toBeGreaterThan(3);
  });

  it("has no Stripe, Paymob, Telr or Amwal in any shopper text", () => {
    const found: string[] = [];
    for (const file of files) {
      const rows: Array<[string, string]> = [];
      texts(JSON.parse(readFileSync(file, "utf8")), "", rows);
      for (const [key, text] of rows) {
        if (GATEWAYS.test(text)) found.push(`${file.replace(process.cwd(), "")}: ${key} = ${text}`);
      }
    }
    expect(found).toEqual([]);
  });
});
