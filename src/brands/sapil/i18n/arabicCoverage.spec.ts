import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { ENGLISH } from "./catalog";

/**
 * Sapil's Arabic wording against Sapil's English (UAE-G360).
 *
 * The loader reads English first and lays each language's file over it, so a key the Arabic file
 * does not have is shown in English to an Arabic shopper, silently. These tests keep that list a
 * reviewed one: a new English key without Arabic, or a key renamed in English but not in Arabic
 * (its Arabic then lost), fails here until it is translated or added below with its reason.
 * New English wording reads English until the translation pack brings the Arabic (AGENTS.md rule 7);
 * the go-live runbook has the step (Sapil Arabic translation pack, consent text first).
 */
const ARABIC_DIR = path.resolve(__dirname, "messages/ar");

const ARABIC: Record<string, Record<string, unknown>> = Object.fromEntries(
  readdirSync(ARABIC_DIR)
    .filter((name) => name.endsWith(".json"))
    .map((name) => [
      name.replace(/\.json$/, ""),
      JSON.parse(readFileSync(path.join(ARABIC_DIR, name), "utf8")) as Record<
        string,
        unknown
      >,
    ]),
);

/** Sapil English keys the Arabic files leave out today, each group with its reason. */
const ENGLISH_ON_PURPOSE: string[] = [
  // Sign-up and sign-in by email or phone, first and last name (website b066b6e): new English wording,
  // waits for the translation pack. registerOffersConsent is the marketing consent line on sign-up:
  // first in the pack, a consent must be read in the shopper's language.
  "account.authEmailPlaceholder",
  "account.authFirstNamePlaceholder",
  "account.authLastNamePlaceholder",
  "account.authErrFirstName",
  "account.registerCodesAccentEmail",
  "account.registerCodesAccentPhone",
  "account.registerCodesLedeEmail",
  "account.registerCodesLedePhone",
  "account.registerAccountFoundLedeEmail",
  "account.loginConfirmLedePhone",
  "account.registerOffersConsent",
  // Account pages (dashboard, profile, addresses, wishlist, reviews, order detail, tracking):
  // English wording added with the account rework, waits for the translation pack.
  "account.dashContact",
  "account.profilePhoneVerified",
  "account.profileSaved",
  "account.addressesPostal",
  "account.wishlistAdd",
  "account.reviewsRating",
  "account.odStatusTitle",
  "account.odTaxIncludedLabel",
  "account.trackNumberPlaceholder",
  // Sign-in photo slideshow (captions and badges), the account dashboard's help links, the order
  // tracking form and the empty wishlist (Sapil UI fixes, Dec 2026): new English wording, waits for
  // the translation pack.
  "account.authBadgeGenuine",
  "account.authBadgeSecure",
  "account.authBadgeTrack",
  "account.authSlide1Kicker",
  "account.authSlide1Heading",
  "account.authSlide1Body",
  "account.authSlide2Kicker",
  "account.authSlide2Heading",
  "account.authSlide2Body",
  "account.authSlide3Kicker",
  "account.authSlide3Heading",
  "account.authSlide3Body",
  "account.dashFaq",
  "account.dashReturns",
  "account.dashViewOrder",
  "account.trackFormTitle",
  "account.trackSignInShort",
  "account.wishlistEmptyTitle",
  // Cancel on the 3-D Secure overlay (UAE-G373 / G483, R4-C): new English wording, waits for the
  // translation pack.
  "checkout.threeDsCancel",
  // Free-shipping progress named after the shipping method, and the per-line quantity limit
  // (UAE-G461): new English wording, waits for the translation pack.
  "bag.shipFreeOverMethod",
  "bag.shipAddMethod",
  "bag.shipUnlockedMethod",
  "bag.shipUnlockedMethodDetail",
  "bag.lineLimit",
  // Checkout questions, the plain phone error and the method-named free-shipping line:
  // new English wording, waits for the translation pack.
  "checkout.phoneErrorPlain",
  "checkout.trustFreeOverMethod",
  "checkout.sectionQuestions",
  "checkout.questionChoose",
  "checkout.questionRequiredError",
  "checkout.questionTickError",
  // Product page: low stock, per-line limit and the same-day order cut-off countdown:
  // new English wording, waits for the translation pack.
  "product.fewLeft",
  "product.lineLimit",
  "product.cutoff",
  "product.cutoffHoursMinutes",
  "product.cutoffHours",
  "product.cutoffMinutes",
];

const englishKeys = Object.entries(ENGLISH).flatMap(([area, entries]) =>
  Object.keys(entries).map((key) => `${area}.${key}`),
);
const arabicValue = (fullKey: string): unknown => {
  const dot = fullKey.indexOf(".");
  return ARABIC[fullKey.slice(0, dot)]?.[fullKey.slice(dot + 1)];
};
const slotNames = (value: unknown) =>
  [
    ...new Set(
      [...JSON.stringify(value).matchAll(/\{(\w+)\}/g)].map((m) => m[1]),
    ),
  ].sort();

describe("Sapil Arabic wording", () => {
  it("has a file for every Sapil area, and no area English does not have", () => {
    expect(Object.keys(ARABIC).sort()).toEqual(Object.keys(ENGLISH).sort());
  });

  it("has every Sapil English key, or leaves it out on purpose (reviewed list)", () => {
    const missing = englishKeys.filter((key) => arabicValue(key) === undefined);
    expect(missing.sort()).toEqual([...ENGLISH_ON_PURPOSE].sort());
  });

  it("has no key that Sapil English does not define (a key renamed in English only)", () => {
    const english = new Set(englishKeys);
    const stale = Object.entries(ARABIC).flatMap(([area, entries]) =>
      Object.keys(entries)
        .map((key) => `${area}.${key}`)
        .filter((key) => !english.has(key)),
    );
    expect(stale).toEqual([]);
  });

  it("uses the same {slots} as English", () => {
    for (const key of englishKeys) {
      const value = arabicValue(key);
      if (value === undefined) continue;
      const english = (ENGLISH as Record<string, Record<string, unknown>>)[
        key.slice(0, key.indexOf("."))
      ][key.slice(key.indexOf(".") + 1)];
      // A plural form may say the number in words: {count} is optional there.
      const plural = typeof value === "object" && value !== null;
      const comparable = (names: string[]) =>
        plural ? names.filter((name) => name !== "count") : names;
      expect(comparable(slotNames(value)), `ar: ${key}`).toEqual(
        comparable(slotNames(english)),
      );
    }
  });
});
