import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { ENGLISH } from "./catalog";

/**
 * Sapil's Arabic wording against Sapil's English (UAE-G360).
 *
 * The loader reads English first and lays each language's file over it, so a key the Arabic file
 * does not have is shown in English until the translation pack brings the Arabic (AGENTS.md rule 7).
 * A missing translation is not a failure here: `npm run i18n:check` lists those keys ("keys left to
 * English") for the pack. What fails is Arabic that would be wrong or lost: a key English no longer
 * has (renamed in English only) or {slots} that differ from English.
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
