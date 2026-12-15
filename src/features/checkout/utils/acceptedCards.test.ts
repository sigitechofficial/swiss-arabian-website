import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { acceptedCardBrands, acceptedCardsLine, cardBrandName } from "./acceptedCards";
import { paymentGroups } from "./paymentOptions";
import type { PaymentMethodOption } from "../types/checkout";
import { sapilCardsLine } from "@/brands/sapil/components/checkout/cardBrands";

const method = (over: Partial<PaymentMethodOption>): PaymentMethodOption => ({
  zonePaymentMethodId: "zpm",
  paymentMethodId: "pm",
  providerCode: "paymob",
  methodCode: "card",
  methodType: "CARD",
  displayName: "Credit / Debit Card",
  isDefault: true,
  ...over,
});

describe("accepted cards (D218)", () => {
  it("reads the market's cards once each, in the admin's order", () => {
    expect(acceptedCardBrands({ acceptedCardBrands: ["jaywan", "VISA", "visa", " amex "] })).toEqual([
      "JAYWAN",
      "VISA",
      "AMEX",
    ]);
    expect(acceptedCardBrands({})).toEqual([]);
    expect(acceptedCardBrands(null)).toEqual([]);
  });

  it("names them in one line; a code the site does not know yet is shown as sent", () => {
    expect(acceptedCardsLine({ acceptedCardBrands: ["VISA", "MASTERCARD", "AMEX", "JAYWAN"] })).toBe(
      "Visa, Mastercard, Amex, Jaywan",
    );
    expect(acceptedCardsLine({ acceptedCardBrands: ["MADA", "VISA"] }, cardBrandName, " · ")).toBe("mada · Visa");
    expect(cardBrandName("NEWCARD")).toBe("NEWCARD");
    expect(acceptedCardsLine({ acceptedCardBrands: [] })).toBe("");
  });

  it("checkout's card row shows the method's own cards as its line and marks", () => {
    const rows = paymentGroups(
      [method({ acceptedCardBrands: ["VISA", "MASTERCARD", "AMEX", "JAYWAN"] })],
      { state: "idle" },
      "en",
    )[0].rows;
    const card = rows.find((row) => row.kind === "card");
    expect(card?.sub).toBe("Visa, Mastercard, Amex, Jaywan");
    expect(card?.marks).toEqual(["VISA", "MASTERCARD", "AMEX", "JAYWAN"]);
  });

  it("a card method listing no cards shows no line and no marks (never a guessed list)", () => {
    const rows = paymentGroups([method({ acceptedCardBrands: [] })], { state: "idle" }, "en")[0].rows;
    const card = rows.find((row) => row.kind === "card");
    expect(card?.sub).toBeUndefined();
    expect(card?.marks).toEqual([]);
  });

  it("Sapil words them in its own language, with its comma", () => {
    const words: Record<string, string> = {
      "checkout.cardBrandVisa": "فيزا",
      "checkout.cardBrandMastercard": "ماستركارد",
      "checkout.cardBrandJaywan": "Jaywan",
      "checkout.cardBrandSeparator": "، ",
    };
    const t = ((key: string) => words[key] ?? key) as Parameters<typeof sapilCardsLine>[1];
    expect(sapilCardsLine({ acceptedCardBrands: ["VISA", "MASTERCARD", "JAYWAN"] }, t)).toBe(
      "فيزا، ماستركارد، Jaywan",
    );
  });
});

/** Every source file under a folder (no tests). */
function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sources(full);
    return /\.tsx?$/.test(entry.name) && !/\.(test|spec)\./.test(entry.name) ? [full] : [];
  });
}

/** The code without its comments (comments may quote a card line; shoppers never read them). */
function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
}

describe("no card list written into the shop's code (D218)", () => {
  // The design kit's sample page is not a shop page.
  const ALLOWED = new Set(["brands/sapil/kit/SapilKit.tsx"]);

  it("names cards only from the market's list", () => {
    const src = path.resolve(__dirname, "../../..");
    const found = sources(src)
      .map((file) => path.relative(src, file).replaceAll("\\", "/"))
      .filter((file) => !ALLOWED.has(file))
      .filter((file) => /Visa\s*(,|·|and|و)\s*Mastercard/i.test(withoutComments(readFileSync(path.join(src, file), "utf8"))));
    expect(found).toEqual([]);
  });
});

describe("the scan of that guard", () => {
  it("reads code, not comments", () => {
    expect(withoutComments('/** "Visa, Mastercard" */\nconst a = 1; // Visa, Mastercard\n')).not.toMatch(/Visa/);
    expect(withoutComments('const s = "Visa, Mastercard";')).toMatch(/Visa, Mastercard/);
    expect(withoutComments('const url = "https://x.test/a";')).toContain("https://x.test/a");
  });
});
