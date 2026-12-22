import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * UAE-G1233: a return or exchange window is the market's after-sales policy (Admin → After-sales).
 * Shopper texts name it with a value ({days} from `returnPromise`, or the `{returnWindowDays}`
 * content token), never a typed number, so no page says "7-day returns" while the policy says 14.
 * The same rule as the backend's save check for CMS text (`content-policy-values.ts`).
 */
const NUMBER = String.raw`(?:\d+|[٠-٩]+|one|two|three|five|seven|ten|fourteen|fifteen|twenty|thirty|sixty|ninety|sept|quatorze|quinze|trente|سبعة|سبع|عشرة|عشر|ثلاثين|ثلاثون)`;
const DAY = String.raw`(?:days?|jours?|يومًا|يوماً|يوما|يوم|أيام|ايام)`;
const WORDING = String.raw`(?:returns?|returning|exchanges?|refunds?|retours?|retourner|échanges?|rembours\w*|الإرجاع|إرجاع|ارجاع|استرجاع|استبدال|الاستبدال|استرداد|الاسترداد)`;
const GAP = String.raw`[^.!?؟\n]{0,40}?`;
/** Working / business days are processing times ("card refunds take 5–10 working days"), not a window. */
const NOT_WORKING_DAYS = String.raw`(?![\p{L}\p{M}])(?!\s*(?:ouvr|عمل|working|business))`;
const WINDOW = String.raw`${NUMBER}\s*[-‐ ]?\s*${DAY}${NOT_WORKING_DAYS}`;
const TYPED_WINDOW = new RegExp(`(?:${WINDOW}${GAP}${WORDING})|(?:${WORDING}${GAP}${WINDOW})`, "iu");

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

describe("shopper texts never type a return window (UAE-G1233)", () => {
  const files = [
    ...messageFiles(join(process.cwd(), "src/messages")),
    ...messageFiles(join(process.cwd(), "src/brands/sapil/i18n/messages")),
  ];

  it("the rule catches a typed window and lets a value through", () => {
    expect(TYPED_WINDOW.test("Easy 7-day returns")).toBe(true);
    expect(TYPED_WINDOW.test("إرجاع سهل خلال ٧ أيام")).toBe(true);
    expect(TYPED_WINDOW.test("Free returns within {days} days")).toBe(false);
    expect(TYPED_WINDOW.test("Delivered in 2 days")).toBe(false);
    expect(TYPED_WINDOW.test("Les remboursements peuvent mettre 5 à 10 jours ouvrés")).toBe(false);
  });

  it("no message file types one", () => {
    expect(files.length).toBeGreaterThan(3);
    const found: string[] = [];
    for (const file of files) {
      const rows: Array<[string, string]> = [];
      texts(JSON.parse(readFileSync(file, "utf8")), "", rows);
      for (const [key, text] of rows) {
        if (TYPED_WINDOW.test(text)) found.push(`${file.replace(process.cwd(), "")}: ${key} = ${text}`);
      }
    }
    expect(found).toEqual([]);
  });
});
