import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import ar from "@/messages/ar.json";
import en from "@/messages/en.json";
import fr from "@/messages/fr.json";
import { createTranslator } from "@/lib/i18n/messages";
import { acceptedCardBrands, acceptedCards, acceptedCardsLine, tidyCardLabel } from "./acceptedCards";
import { paymentGroups } from "./paymentOptions";
import type { PaymentMethodOption } from "../types/checkout";
import { cardSchemeName } from "@/lib/format/cardScheme";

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

/** What the backend's card catalogue sends (UAE-G1230). */
const NAMED = {
  acceptedCardBrands: ["VISA", "MASTERCARD", "AMEX", "JAYWAN"],
  acceptedCards: [
    { code: "VISA", name: "Visa" },
    { code: "MASTERCARD", name: "Mastercard" },
    { code: "AMEX", name: "American Express" },
    { code: "JAYWAN", name: "Jaywan" },
  ],
};

const translators = {
  en: createTranslator("en", en as never),
  ar: createTranslator("ar", ar as never),
  fr: createTranslator("fr", fr as never),
};

describe("accepted cards (D218, UAE-G1230)", () => {
  it("reads the market's cards once each, in the admin's order", () => {
    expect(acceptedCardBrands({ acceptedCardBrands: ["jaywan", "VISA", "visa", " amex "] })).toEqual([
      "JAYWAN",
      "VISA",
      "AMEX",
    ]);
    expect(acceptedCardBrands({})).toEqual([]);
    expect(acceptedCardBrands(null)).toEqual([]);
  });

  it("names them with the backend's names, joined by the page language's separator", () => {
    const line = (locale: keyof typeof translators) =>
      acceptedCardsLine(NAMED, translators[locale]("checkout.pay.cardSeparator"));
    expect(line("en")).toBe("Visa, Mastercard, American Express, Jaywan");
    expect(line("ar")).toBe("Visa، Mastercard، American Express، Jaywan");
    // A third language: nothing is written for English and Arabic only.
    expect(line("fr")).toBe("Visa, Mastercard, American Express, Jaywan");
    expect(acceptedCardsLine({ acceptedCardBrands: [] }, ", ")).toBe("");
  });

  it("an older backend that sends codes only: each code's tidy label, never an empty line", () => {
    expect(acceptedCardsLine({ acceptedCardBrands: ["VISA", "AMEX", "UNIONPAY", "DINERS"] }, ", ")).toBe(
      "Visa, Amex, Unionpay, Diners",
    );
    expect(tidyCardLabel("CARTES_BANCAIRES")).toBe("Cartes Bancaires");
    // A code the catalogue has no name for keeps its tidy label next to the named ones.
    expect(
      acceptedCards({ acceptedCardBrands: ["VISA", "NEWCARD"], acceptedCards: [{ code: "VISA", name: "Visa" }, { code: "NEWCARD", name: "" }] }),
    ).toEqual([
      { code: "VISA", name: "Visa" },
      { code: "NEWCARD", name: "Newcard" },
    ]);
  });

  it("a paid card: the backend's scheme name, else the code's tidy label", () => {
    expect(cardSchemeName("amex", "American Express")).toBe("American Express");
    expect(cardSchemeName("amex")).toBe("Amex");
    expect(cardSchemeName(null)).toBeNull();
  });

  it("checkout's card row shows the method's own cards as its line and marks", () => {
    const rows = paymentGroups([method(NAMED)], { state: "idle" }, "en")[0].rows;
    const card = rows.find((row) => row.kind === "card");
    expect(card?.sub).toBe("Visa, Mastercard, American Express, Jaywan");
    expect(card?.marks).toEqual(["VISA", "MASTERCARD", "AMEX", "JAYWAN"]);
  });

  it("the same line in Arabic, for every brand (Sapil's card row reads this line)", () => {
    const rows = paymentGroups([method(NAMED)], { state: "idle" }, "ar", undefined, translators.ar)[0].rows;
    expect(rows.find((row) => row.kind === "card")?.sub).toBe("Visa، Mastercard، American Express، Jaywan");
  });

  it("a card method listing no cards shows no line and no marks (never a guessed list)", () => {
    const rows = paymentGroups([method({ acceptedCardBrands: [] })], { state: "idle" }, "en")[0].rows;
    const card = rows.find((row) => row.kind === "card");
    expect(card?.sub).toBeUndefined();
    expect(card?.marks).toEqual([]);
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

/** Every message file (shared and per brand). */
function messageFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return messageFiles(full);
    return /\.json$/.test(entry.name) && /[\\/]messages[\\/]/.test(full) ? [full] : [];
  });
}

/** The code without its comments (comments may quote a card line; shoppers never read them). */
function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
}

describe("no card list written into the shop's code (D218)", () => {
  // The design kit's sample page is not a shop page.
  const ALLOWED = new Set(["brands/sapil/kit/SapilKit.tsx"]);

  it("names cards only from the market's list (code and every message file)", () => {
    const src = path.resolve(__dirname, "../../..");
    const found = [...sources(src), ...messageFiles(src)]
      .map((file) => path.relative(src, file).replaceAll("\\", "/"))
      .filter((file) => !ALLOWED.has(file))
      .filter((file) => /Visa\s*(,|،|·|and|و)\s*Mastercard/i.test(withoutComments(readFileSync(path.join(src, file), "utf8"))));
    expect(found).toEqual([]);
  });

  it("keeps no card name table: names come from the backend's card catalogue (UAE-G1230)", () => {
    const src = path.resolve(__dirname, "../../..");
    const tables = [...sources(src), ...messageFiles(src)]
      .map((file) => path.relative(src, file).replaceAll("\\", "/"))
      .filter((file) => !ALLOWED.has(file))
      .filter((file) =>
        /\bAMEX\b\s*:\s*(\{[^}]*name:\s*)?["']Am|["']American Express["']|"cardBrand(Amex|Visa|Mastercard)"/.test(
          withoutComments(readFileSync(path.join(src, file), "utf8")),
        ),
      );
    expect(tables).toEqual([]);
  });
});

describe("the scan of that guard", () => {
  it("reads code, not comments", () => {
    expect(withoutComments('/** "Visa, Mastercard" */\nconst a = 1; // Visa, Mastercard\n')).not.toMatch(/Visa/);
    expect(withoutComments('const s = "Visa, Mastercard";')).toMatch(/Visa, Mastercard/);
    expect(withoutComments('const url = "https://x.test/a";')).toContain("https://x.test/a");
  });
});
