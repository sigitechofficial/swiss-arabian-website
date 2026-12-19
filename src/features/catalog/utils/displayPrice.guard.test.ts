import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * One shopper price (D56 root fix, `_reports/qa-plans/one-shopper-price-2026-12-13.md`): a product's
 * price on any screen of either brand is its display price (`useProductDisplayPrice`: list price,
 * markdown and this shopper's automatic discount joined by one rule), never its raw `.price`.
 * D56 happened because each screen did that join itself, and the screens that forgot showed a price
 * the bag did not charge.
 *
 * This guard fails when storefront code:
 * - formats a raw `<something>.price` as money (`formatMoney(product.price…)`, `money(p.price…)`);
 * - rounds a price, amount or threshold with `Math.round` (AUD-01: ⃃52.60 read "53");
 * - adds raw `.price` values up for a total (a bundle "Add all" names what the cards show).
 * Baseline 0. Bag, checkout and order LINE amounts are priced by the promotion engine and never
 * format a product's `.price`, so they need no exception.
 */
const SRC = path.join(__dirname, "..", "..", "..");

/** Files allowed to read a raw price, each with its reason. */
const ALLOWED: Record<string, string> = {
  "features/catalog/utils/displayPrice.ts": "the one rule itself",
};

const PATTERNS: { name: string; re: RegExp }[] = [
  {
    name: "a raw .price formatted as money",
    re: /\b(?:formatMoney|formatSapilPrice|formatPrice|money|price)\(\s*[A-Za-z_$][\w$]*(?:\??\.[A-Za-z_$][\w$]*)*\??\.price\b/,
  },
  {
    name: "Math.round on a price, amount or threshold",
    re: /Math\.round\([^)]*(?:[Pp]rice|[Aa]mount|freeOver|[Tt]hreshold|\.from\b)/,
  },
  { name: "a total summed from raw .price values", re: /\.reduce\([^;]*\.price\b/ },
];

function storefrontFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return name === "node_modules" || name === "test" ? [] : storefrontFiles(full);
    return /\.(ts|tsx)$/.test(name) && !/\.(test|spec)\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

describe("one shopper price (D56)", () => {
  it("the patterns catch what D56 and the audit found", () => {
    const [raw, round, sum] = PATTERNS.map((p) => p.re);
    expect(raw.test("formatMoney(product.price, product.currency)")).toBe(true);
    expect(raw.test("{price(p.price, p.currency)}")).toBe(true);
    expect(raw.test("money(product.price as number)")).toBe(true);
    expect(raw.test("listing.money(first.price as number)")).toBe(true);
    expect(raw.test("formatMoney(price.now, price.currency)")).toBe(false);
    expect(round.test("{Math.round(p.price as number)}")).toBe(true);
    expect(round.test("String(Math.round(freeOver))")).toBe(true);
    expect(round.test("{Math.round(stats.from)}")).toBe(true);
    expect(round.test("Math.round(Math.abs(x) * 2)")).toBe(false);
    expect(sum.test("sellable.reduce((s, { product: p }) => s + (p.price ?? 0), 0)")).toBe(true);
  });

  it("no storefront file shows or sums a raw product price", () => {
    const offences = storefrontFiles(SRC).flatMap((file) => {
      const rel = path.relative(SRC, file).split(path.sep).join("/");
      if (ALLOWED[rel]) return [];
      return readFileSync(file, "utf8")
        .split("\n")
        .flatMap((line, i) => PATTERNS.filter((p) => p.re.test(line)).map((p) => `${rel}:${i + 1} ${p.name}: ${line.trim()}`));
    });
    expect(offences).toEqual([]);
  });

  // One price from product page to bag (2026-12-19): before this shopper's answer arrives a display
  // price is `pending`, and its `now` is the list price, which the bag may not charge. A file that
  // reads a display price's amount itself (not through DisplayPriceText / ShopperPrice /
  // SapilShopperPrice / the Sapil card model) must say what it shows while it is pending.
  it("every file that reads a display price's amount handles the pending price", () => {
    const readsDisplayPrice = /useProductDisplayPrices?\(|useOfferProductPrice\(|: DisplayPrice\b|DisplayPrice \| null/;
    const readsAmount = /\b(?!Date\b|performance\b|f\b)[A-Za-z_$][\w$]*\??\.now\b/;
    const offences = storefrontFiles(SRC).flatMap((file) => {
      const rel = path.relative(SRC, file).split(path.sep).join("/");
      if (ALLOWED[rel]) return [];
      const text = readFileSync(file, "utf8");
      if (!readsDisplayPrice.test(text) || !readsAmount.test(text)) return [];
      return /\bpending\b|PendingPrice/.test(text) ? [] : [rel];
    });
    expect(offences).toEqual([]);
  });
});
