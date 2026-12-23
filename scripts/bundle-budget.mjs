#!/usr/bin/env node
/**
 * The JavaScript a shopper's first visit loads, per key page, after `next build` (UAE-G840).
 * Reads each route's client-reference manifest (its entry JS files), gzips them and fails when a
 * page goes over its budget or carries code that belongs to another page (card payment forms on a
 * shop page). Budgets only go down: lower them when a change makes pages lighter.
 *
 * usage: node scripts/bundle-budget.mjs  (after `npm run build`)
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const ROOT = process.cwd();
const APP = path.join(ROOT, ".next/server/app/[site]/[locale]");

/** KB gzipped. Measured 2026-12-23 without the HTML cleaner and zod: 468-514 (shop), 601 (checkout). Target: 300. */
const BUDGETS = [
  { route: "(shop)/page", kb: 525 },
  { route: "(shop)/collections/[slug]/page", kb: 510 },
  { route: "(shop)/products/[slug]/page", kb: 540 },
  { route: "(shop)/cart/page", kb: 495 },
  { route: "(checkout)/checkout/page", kb: 630 },
];

/** Code that only its own page may load. */
const FORBIDDEN_OUTSIDE_CHECKOUT = ["loadStripe", "PaymentElement"];

/**
 * Heavy libraries no key page may load up front (about 170 KB together, on every page until
 * 2026-12-23): the HTML cleaner (sanitize-html) and the form checker (zod), each found by a word
 * only its own code uses. Import `stripHtml` / `readableText` instead of the cleaner, load the
 * cleaner with next/dynamic, and keep zod to the forms and the server.
 */
const FORBIDDEN_ON_KEY_PAGES = { "sanitize-html": "allowedSchemesAppliedToAttributes", zod: "invalid_union" };

const cache = new Map();
function chunk(file) {
  if (!cache.has(file)) {
    const full = path.join(ROOT, ".next", file.replace(/^\/_next\//, ""));
    const src = fs.existsSync(full) ? fs.readFileSync(full) : Buffer.alloc(0);
    cache.set(file, { gz: zlib.gzipSync(src).length, text: src.toString("utf8") });
  }
  return cache.get(file);
}

function entryChunks(route) {
  const file = path.join(APP, `${route}_client-reference-manifest.js`);
  if (!fs.existsSync(file)) throw new Error(`No client-reference manifest for ${route}: run next build first.`);
  globalThis.__RSC_MANIFEST = {};
  new Function(fs.readFileSync(file, "utf8"))();
  const manifest = Object.values(globalThis.__RSC_MANIFEST)[0];
  return [...new Set(Object.values(manifest.entryJSFiles ?? {}).flat())].filter((c) => c.endsWith(".js"));
}

let failed = false;
for (const { route, kb } of BUDGETS) {
  const chunks = entryChunks(route);
  const total = Math.round(chunks.reduce((sum, c) => sum + chunk(c).gz, 0) / 1024);
  const loads = (needle) => chunks.some((c) => chunk(c).text.includes(needle));
  const strays = [
    ...(route.includes("checkout") ? [] : FORBIDDEN_OUTSIDE_CHECKOUT.filter(loads)),
    ...Object.keys(FORBIDDEN_ON_KEY_PAGES).filter((name) => loads(FORBIDDEN_ON_KEY_PAGES[name])),
  ];
  const ok = total <= kb && strays.length === 0;
  if (!ok) failed = true;
  console.log(`${ok ? "ok  " : "FAIL"} ${route.padEnd(34)} ${String(total).padStart(4)} KB gz (budget ${kb})${strays.length ? ` carries ${strays.join(", ")}` : ""}`);
}
if (failed) {
  console.error("Bundle budget exceeded (scripts/bundle-budget.mjs).");
  process.exit(1);
}
