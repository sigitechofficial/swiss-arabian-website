import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * One money format (J-UX4, after 7b683143 / 0e470e5c): every price a shopper reads goes through the
 * site's one formatter (`formatMoney` and its helpers in `lib/format/money.ts`), which writes the
 * market's own currency sign (the new dirham sign in the UAE). A currency code glued to an amount by
 * hand ("AED 209.00") was how the subscription card showed two formats side by side.
 *
 * This guard fails when storefront code builds a price string itself:
 * - JSX that puts a currency code next to a value (`{item.currencyCode} {item.amount}`);
 * - a template that does the same (`${currency} ${amount}`, `${amount} ${currencyCode}`).
 * Baseline 0.
 */
const SRC = path.join(__dirname, "..", "..");

/** Files that draw the formatter's own two parts (`formatMoneyParts`) side by side, with the reason. */
const ALLOWED: Record<string, string> = {
  "brands/sapil/components/checkout/CheckoutParts.tsx":
    "draws formatMoneyParts' sign and number at their own sizes (UAE-G900); both parts come from the formatter",
};

const CURRENCY = String.raw`[A-Za-z_$][\w$]*(?:\??\.[A-Za-z_$][\w$]*)*\??\.?[cC]urrency(?:Code)?`;
const VALUE = String.raw`[A-Za-z_$][\w$]*(?:\??\.[A-Za-z_$][\w$]*)*`;

const PATTERNS: { name: string; re: RegExp }[] = [
  { name: "JSX: a currency code beside a value", re: new RegExp(String.raw`\{\s*(?:${CURRENCY}|[cC]urrency(?:Code)?)\s*\}\s*\{\s*${VALUE}\s*\}`) },
  { name: "JSX: a value beside a currency code", re: new RegExp(String.raw`\{\s*${VALUE}\s*\}\s*\{\s*(?:${CURRENCY}|[cC]urrency(?:Code)?)\s*\}`) },
  { name: "template: a currency code beside a value", re: new RegExp(String.raw`\$\{\s*(?:${CURRENCY}|[cC]urrency(?:Code)?)\s*\}\s*\$\{`) },
  { name: "template: a value beside a currency code", re: new RegExp(String.raw`\}\s*\$\{\s*(?:${CURRENCY}|[cC]urrency(?:Code)?)\s*\}`) },
];

function storefrontFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return storefrontFiles(full);
    if (!/\.(ts|tsx)$/.test(name) || /\.(test|spec)\.tsx?$/.test(name) || name.endsWith(".d.ts")) return [];
    return [full];
  });
}

describe("prices are written by the site's one money formatter (J-UX4)", () => {
  it("no storefront file glues a currency code to an amount by hand", () => {
    const offenders = storefrontFiles(SRC).flatMap((file) => {
      const relative = path.relative(SRC, file).replace(/\\/g, "/");
      if (relative in ALLOWED) return [];
      const text = readFileSync(file, "utf8");
      return PATTERNS.filter((pattern) => pattern.re.test(text)).map((pattern) => `${relative}: ${pattern.name}`);
    });
    expect(offenders).toEqual([]);
  });

  it("keeps its allow-list exact: each listed file still draws formatter parts", () => {
    for (const file of Object.keys(ALLOWED)) {
      const text = readFileSync(path.join(SRC, file), "utf8");
      expect(PATTERNS.some((pattern) => pattern.re.test(text))).toBe(true);
    }
  });

  it("catches the shapes it is meant to catch", () => {
    const caught = (code: string) => PATTERNS.some((pattern) => pattern.re.test(code));
    expect(caught("<dd>{detail.data.currencyCode} {detail.data.amount}</dd>")).toBe(true);
    expect(caught("<dd>{item.amount} {item.currencyCode}</dd>")).toBe(true);
    expect(caught("const label = `${order.currency} ${order.total}`;")).toBe(true);
    expect(caught("const label = `${total} ${currencyCode}`;")).toBe(true);
    expect(caught("<dd>{formatMoney(item.amount, item.currencyCode)}</dd>")).toBe(false);
  });
});
