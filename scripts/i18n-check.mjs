#!/usr/bin/env node
/**
 * npm run i18n:check [-- --root <website folder>]
 *
 * Checks every language file against English, with the rules the backend
 * translation pack import uses:
 *   - src/messages/<locale>.json against en.json;
 *   - each brand's own storefront texts,
 *     src/brands/<brand>/i18n/messages/<locale>/<area>.json against en/<area>.json;
 *   - src/lib/i18n/translation-approvals.json names only texts that exist;
 *   - no message file, English included, holds a key twice in one object (UAE-G1266:
 *     JSON keeps only the last, so a doubled block or a second text for a key went unseen).
 * Errors (exit code 1): a key English has that a language leaves out, unless
 * src/lib/i18n/translations-pending.json lists it for that language (the owner's content
 * list: no silent English on a non-English page); a pending key that is translated now or
 * that English does not have (the list only shrinks); a key English does not have, an area English does not
 * have, a plain text where English has plural forms (or the other way round), a
 * plural form name other than zero/one/two/few/many/other, a plural without
 * `other`, a plural that leaves out a form its language needs (the language's own
 * rules, Intl.PluralRules: "1 طرق للتوفير" was on the shop because Arabic had only
 * `other`), {placeholders} that differ from English. Information: keys waiting for their translation (pending).
 *
 * `--base <git ref>` (CI: the branch merged into): also an error when a change
 * drops a translation because its English text moved to a new key (a rename):
 * the translation must move with it, not fall back to English (UAE-G360).
 * Translators normally change these files through the backend translation pack
 * (backend docs/translation/README.md).
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describeDuplicateKeys, duplicateJsonKeys } from "./lib/json-duplicate-keys.mjs";

const PLURAL_FORMS = ["zero", "one", "two", "few", "many", "other"];
const LOCALE_FILE = /^[a-z]{2,3}(-[a-z0-9]{2,8})*\.json$/;
const LOCALE = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/;

/** Keys a translation may give an extra slot the code fills for every language (with the reason). */
const EXTRA_SLOTS_ALLOWED = {
  // The page passes {label} too; the Arabic wording names the link itself.
  "promo.viewAllBenefits": ["label"],
};

const has = (object, key) => object !== null && typeof object === "object" && Object.hasOwn(object, key);
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isPlural = (value) => isObject(value) && Object.keys(value).every((key) => PLURAL_FORMS.includes(key));

const slotsOf = (value) =>
  [...new Set([...JSON.stringify(value).matchAll(/\{(\w+)\}/g)].map((match) => match[1]))].sort();

/** A file's data; an editor's byte order mark is ignored. */
const readJson = (file) => JSON.parse(readFileSync(file, "utf8").replace(/^﻿/, ""));

function pluralFormsOf(locale) {
  try {
    const found = new Intl.PluralRules(locale).resolvedOptions().pluralCategories;
    return PLURAL_FORMS.filter((form) => found.includes(form));
  } catch {
    return ["one", "other"];
  }
}

/** Problems of one language file, compared with English. */
export function checkMessages(english, messages, locale) {
  const errors = [];
  const warnings = [];
  for (const [key, value] of Object.entries(messages)) {
    if (key === "$comment") continue;
    if (!has(english, key)) {
      errors.push(`${key}: not an English key`);
      continue;
    }
    const reference = english[key];
    if (isObject(value)) {
      const unknown = Object.keys(value).filter((form) => !PLURAL_FORMS.includes(form));
      if (unknown.length) {
        errors.push(`${key}: unknown plural form ${unknown.join(", ")} (plural forms are ${PLURAL_FORMS.join(", ")})`);
        continue;
      }
    }
    if (isPlural(reference) !== isPlural(value) || (typeof value !== "string" && !isPlural(value))) {
      errors.push(`${key}: ${isPlural(reference) ? "needs plural forms" : "must be one text"} like English`);
      continue;
    }
    // A plural form may say the number in words ("منتج واحد"): {count} is optional there.
    const comparable = (names) => (isPlural(value) ? names.filter((name) => name !== "count") : names);
    const allowed = has(EXTRA_SLOTS_ALLOWED, key) ? EXTRA_SLOTS_ALLOWED[key] : [];
    const want = comparable(slotsOf(reference));
    const got = comparable(slotsOf(value)).filter((name) => !allowed.includes(name) || want.includes(name));
    if (want.join() !== got.join()) {
      errors.push(`${key}: placeholders {${got.join("}, {")}} differ from English {${want.join("}, {")}}`);
    }
    if (isPlural(value)) {
      if (typeof value.other !== "string" || !value.other.trim()) errors.push(`${key}: plural forms need "other"`);
      const missing = pluralFormsOf(locale).filter((form) => form !== "other" && !(has(value, form) && value[form].trim()));
      if (missing.length) errors.push(`${key}: plural forms missing for ${locale}: ${missing.join(", ")} (they would read "other")`);
    }
  }
  const missing = Object.keys(english).filter((key) => !has(messages, key));
  return { errors, warnings, missing };
}

/** A text's English wording to compare across a rename: the text, or a plural's `other`. */
const wordingOf = (value) =>
  (typeof value === "string" ? value : isPlural(value) && typeof value.other === "string" ? value.other : "")
    .trim()
    .toLowerCase();

/**
 * Translations a change dropped when it renamed their key: the key had a translation in `before`,
 * is gone from English now, and its English wording reappears under a new key that has no
 * translation. The translation must move to the new key (as the translation pack would keep it).
 */
export function translationsLostOnRename(before, after) {
  const errors = [];
  for (const [key, translated] of Object.entries(before.messages)) {
    if (key === "$comment" || has(after.english, key) || !has(before.english, key)) continue;
    if (!wordingOf(translated)) continue;
    const wording = wordingOf(before.english[key]);
    if (!wording) continue;
    const renamedTo = Object.keys(after.english).filter(
      (next) => !has(before.english, next) && wordingOf(after.english[next]) === wording && !has(after.messages, next),
    );
    for (const next of renamedTo) {
      errors.push(`${next}: renamed from ${key}, whose translation was dropped; move it to ${next}`);
    }
  }
  return errors;
}

/** A file's data at a git ref; null when the file did not exist there. */
function readJsonAt(root, ref, file) {
  const relative = path.relative(root, file).split(path.sep).join("/");
  try {
    return JSON.parse(
      execFileSync("git", ["show", `${ref}:${relative}`], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).replace(/^﻿/, ""),
    );
  } catch (error) {
    if (/does not exist|exists on disk, but not in/.test(String(error.stderr ?? ""))) return null;
    throw error;
  }
}

/** Every language file of the website compared with `ref` for translations lost on a rename. */
export function checkRenames(root, ref) {
  const pairs = [];
  const site = path.join(root, "src", "messages");
  for (const name of readdirSync(site).filter((n) => LOCALE_FILE.test(n) && n !== "en.json")) {
    pairs.push({ label: `src/messages/${name}`, english: path.join(site, "en.json"), messages: path.join(site, name) });
  }
  for (const { brand, dir } of brandMessageFolders(root)) {
    for (const locale of readdirSync(dir).filter((n) => n !== "en" && LOCALE.test(n))) {
      for (const name of readdirSync(path.join(dir, locale))) {
        pairs.push({
          label: `src/brands/${brand}/i18n/messages/${locale}/${name}`,
          english: path.join(dir, "en", name),
          messages: path.join(dir, locale, name),
        });
      }
    }
  }
  const errors = [];
  for (const pair of pairs) {
    const beforeEnglish = readJsonAt(root, ref, pair.english);
    const beforeMessages = readJsonAt(root, ref, pair.messages);
    if (!beforeEnglish || !beforeMessages || !existsSync(pair.english) || !existsSync(pair.messages)) continue;
    const lost = translationsLostOnRename(
      { english: beforeEnglish, messages: beforeMessages },
      { english: readJson(pair.english), messages: readJson(pair.messages) },
    );
    for (const error of lost) errors.push(`${pair.label}: ${error}`);
  }
  return errors;
}

function checked(name, locale, read) {
  try {
    return { name, ...read() };
  } catch (error) {
    return { name, errors: [`not valid JSON: ${error.message}`], warnings: [], missing: [] };
  }
}

/** Checks every <locale>.json next to en.json in `dir`. */
export function checkMessageFolder(dir) {
  const english = readJson(path.join(dir, "en.json"));
  return readdirSync(dir)
    .filter((name) => LOCALE_FILE.test(name) && name !== "en.json")
    .sort()
    .map((name) => {
      const locale = name.replace(/\.json$/, "");
      return { locale, ...checked(name, locale, () => checkMessages(english, readJson(path.join(dir, name)), locale)) };
    });
}

/**
 * Checks a brand's storefront texts: every <locale>/<area>.json in `dir`
 * against en/<area>.json. One result per language and area.
 */
export function checkBrandFolder(dir) {
  const englishDir = path.join(dir, "en");
  const areas = readdirSync(englishDir).filter((name) => name.endsWith(".json"));
  const out = [];
  for (const locale of readdirSync(dir).filter((name) => name !== "en" && statSync(path.join(dir, name)).isDirectory()).sort()) {
    if (!LOCALE.test(locale)) {
      out.push({ locale, name: locale, errors: [`"${locale}" is not a lower-case language code`], warnings: [], missing: [] });
      continue;
    }
    const own = readdirSync(path.join(dir, locale));
    for (const name of areas.filter((area) => !own.includes(area))) {
      // No file for an area: every key of it is untranslated.
      out.push({ locale, name, errors: [], warnings: [], missing: Object.keys(readJson(path.join(englishDir, name))).filter((key) => key !== "$comment") });
    }
    for (const name of own.sort()) {
      if (!areas.includes(name)) {
        out.push({ locale, name, errors: [`${name}: no such area in English`], warnings: [], missing: [] });
        continue;
      }
      out.push({
        locale,
        ...checked(name, locale, () =>
          checkMessages(readJson(path.join(englishDir, name)), readJson(path.join(dir, locale, name)), locale),
        ),
      });
    }
  }
  return out;
}

/** Brand folders with storefront texts of their own: { brand, dir }. */
export function brandMessageFolders(root) {
  const brands = path.join(root, "src", "brands");
  if (!existsSync(brands)) return [];
  return readdirSync(brands)
    .sort()
    .map((brand) => ({ brand, dir: path.join(brands, brand, "i18n", "messages") }))
    .filter(({ dir }) => existsSync(path.join(dir, "en")));
}

/** Ids in translation-approvals.json that name no English text. */
export function checkApprovals(root) {
  const file = path.join(root, "src", "lib", "i18n", "translation-approvals.json");
  if (!existsSync(file)) return [];
  const site = readJson(path.join(root, "src", "messages", "en.json"));
  const brands = Object.fromEntries(brandMessageFolders(root).map(({ brand, dir }) => [brand, path.join(dir, "en")]));
  const exists = (id) => {
    const parts = id.split(":");
    if (parts[0] !== "site") return false;
    if (parts.length === 2) return has(site, parts[1]);
    const [, brand, area, ...rest] = parts;
    const english = has(brands, brand) ? path.join(brands[brand], `${area}.json`) : null;
    return Boolean(english && existsSync(english) && has(readJson(english), rest.join(":")));
  };
  const errors = [];
  for (const approval of readJson(file).approvals ?? []) {
    for (const id of approval.keys ?? []) if (!exists(id)) errors.push(`${id} (approval by ${approval.by}): no such text`);
  }
  return errors;
}

export const PENDING_FILE = path.join("src", "lib", "i18n", "translations-pending.json");

/** translations-pending.json: { "<locale>": { "site" | "<brand>:<area>": [keys] } }; {} when absent. */
export function readPending(root) {
  const file = path.join(root, PENDING_FILE);
  if (!existsSync(file)) return {};
  const { $comment, ...pending } = readJson(file);
  void $comment;
  return pending;
}

/**
 * Keys a language leaves out are errors unless pending for it (`file`: "site" or "<brand>:<area>").
 * A pending key that is translated now, or that English does not have, is an error too. Keys that
 * stay pending are moved from `missing` to `pending`.
 */
export function applyPending(result, pendingKeys, file) {
  const pending = new Set(pendingKeys ?? []);
  const missing = new Set(result.missing);
  const errors = [...result.errors];
  for (const key of result.missing) {
    if (!pending.has(key)) {
      errors.push(`${key}: no ${result.locale} translation (translate it, or list it under ${result.locale} › ${file} in translations-pending.json for the owner)`);
    }
  }
  for (const key of pending) {
    if (!missing.has(key) && result.known?.has(key) === false) errors.push(`${key}: listed as pending but not an English key; remove it from translations-pending.json`);
    else if (!missing.has(key)) errors.push(`${key}: translated now; remove it from translations-pending.json (${result.locale} › ${file})`);
  }
  return { ...result, errors, missing: [], pending: result.missing.filter((key) => pending.has(key)) };
}

/** Every message file (shared and per brand, every language, English included), relative to `root`. */
export function messageFiles(root) {
  const shared = path.join("src", "messages");
  const out = existsSync(path.join(root, shared))
    ? readdirSync(path.join(root, shared)).filter((name) => LOCALE_FILE.test(name)).sort().map((name) => path.join(shared, name))
    : [];
  for (const { dir } of brandMessageFolders(root)) {
    for (const locale of readdirSync(dir).filter((name) => statSync(path.join(dir, name)).isDirectory()).sort()) {
      for (const name of readdirSync(path.join(dir, locale)).filter((file) => file.endsWith(".json")).sort()) {
        out.push(path.relative(root, path.join(dir, locale, name)));
      }
    }
  }
  return out;
}

/** UAE-G1266: a key held twice in one object of any message file. */
export function checkDuplicateKeys(root) {
  return messageFiles(root).flatMap((file) =>
    describeDuplicateKeys(file.split(path.sep).join("/"), duplicateJsonKeys(readFileSync(path.join(root, file), "utf8"))),
  );
}

/** Every check for the website at `root`. */
export function checkWebsite(root) {
  const pending = readPending(root);
  const englishKeys = (file) => new Set(Object.keys(readJson(file)));
  const siteEnglish = englishKeys(path.join(root, "src", "messages", "en.json"));
  const messages = checkMessageFolder(path.join(root, "src", "messages")).map((result) =>
    applyPending({ ...result, known: siteEnglish }, pending[result.locale]?.site, "site"),
  );
  const brands = brandMessageFolders(root).map(({ brand, dir }) => ({
    brand,
    results: checkBrandFolder(dir).map((result) => {
      const area = result.name.replace(/\.json$/, "");
      const english = path.join(dir, "en", result.name);
      const known = existsSync(english) ? englishKeys(english) : new Set();
      return applyPending({ ...result, known }, pending[result.locale]?.[`${brand}:${area}`], `${brand}:${area}`);
    }),
  }));
  const listed = new Set([
    ...messages.map((result) => `${result.locale}|site`),
    ...brands.flatMap(({ brand, results }) => results.map((result) => `${result.locale}|${brand}:${result.name.replace(/\.json$/, "")}`)),
  ]);
  const pendingErrors = [];
  for (const [locale, files] of Object.entries(pending)) {
    for (const file of Object.keys(files ?? {})) {
      if (!listed.has(`${locale}|${file}`)) pendingErrors.push(`translations-pending.json: ${locale} › ${file} names no message file`);
    }
  }
  return { messages, brands, approvals: checkApprovals(root), pendingErrors, duplicates: checkDuplicateKeys(root) };
}

function print(label, result) {
  const pending = result.pending ?? [];
  console.log(`${label}: ${result.errors.length} errors, ${result.warnings.length} warnings, ${pending.length} pending (owner's content list)`);
  for (const error of result.errors) console.log(`  error   ${error}`);
  for (const warning of result.warnings) console.log(`  warning ${warning}`);
  if (pending.length) console.log(`  pending ${pending.join(", ")}`);
  return result.errors.length > 0;
}

function main() {
  const args = process.argv.slice(2);
  const at = args.indexOf("--root");
  const root = at >= 0 && args[at + 1] ? path.resolve(args[at + 1]) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const result = checkWebsite(root);
  let failed = false;
  for (const file of result.messages) failed = print(`src/messages/${file.locale}.json`, file) || failed;
  for (const { brand, results } of result.brands) {
    for (const file of results) failed = print(`src/brands/${brand}/i18n/messages/${file.locale}/${file.name}`, file) || failed;
  }
  for (const error of result.approvals) console.log(`  error   translation-approvals.json: ${error}`);
  failed ||= result.approvals.length > 0;
  for (const error of result.pendingErrors) console.log(`  error   ${error}`);
  failed ||= result.pendingErrors.length > 0;
  console.log(`duplicate keys: ${result.duplicates.length}`);
  for (const error of result.duplicates) console.log(`  error   ${error}`);
  failed ||= result.duplicates.length > 0;
  const baseAt = args.indexOf("--base");
  if (baseAt >= 0 && args[baseAt + 1]) {
    const renamed = checkRenames(root, args[baseAt + 1]);
    console.log(`renames since ${args[baseAt + 1]}: ${renamed.length} translations dropped`);
    for (const error of renamed) console.log(`  error   ${error}`);
    failed ||= renamed.length > 0;
  }
  process.exitCode = failed ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
