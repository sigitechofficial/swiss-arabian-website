#!/usr/bin/env node
/**
 * Copies a Paymob Pixel release into public/assets/payments/paymob-pixel/<version>/ (D217).
 * Checkout serves Pixel from our own site, not a public CDN; this is how a new release gets there.
 *
 *   node scripts/vendor-paymob-pixel.mjs 1.2.11
 *
 * Downloads the package from the npm registry, refuses it unless its sha512 matches the registry's
 * integrity, writes main.js and its licence notices unchanged, and prints the two constants to set
 * in src/features/checkout/utils/paymobPixel.ts. Then remove the old version's folder.
 */
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const version = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(version ?? "")) {
  console.error("Usage: node scripts/vendor-paymob-pixel.mjs <version>  (for example 1.2.10)");
  process.exit(1);
}

const meta = await (await fetch(`https://registry.npmjs.org/paymob-pixel/${version}`)).json();
if (!meta?.dist?.tarball || !meta.dist.integrity) throw new Error(`paymob-pixel ${version} not found on npm`);

const tarball = Buffer.from(await (await fetch(meta.dist.tarball)).arrayBuffer());
const [algorithm, expected] = meta.dist.integrity.split("-", 2);
const actual = createHash(algorithm).update(tarball).digest("base64");
if (actual !== expected) throw new Error("The download does not match the npm registry's integrity: not used");

const work = mkdtempSync(path.join(tmpdir(), "paymob-pixel-"));
try {
  writeFileSync(path.join(work, "pkg.tgz"), tarball);
  execFileSync("tar", ["-xzf", "pkg.tgz"], { cwd: work });
  const target = path.resolve("public/assets/payments/paymob-pixel", version);
  mkdirSync(target, { recursive: true });
  for (const file of ["main.js", "3rdpartylicenses.txt", "package.json"]) {
    copyFileSync(path.join(work, "package", file), path.join(target, file));
  }
  const sri = createHash("sha384").update(readFileSync(path.join(target, "main.js"))).digest("base64");
  console.log(`Copied paymob-pixel ${version} (${meta.license}) to ${target}`);
  console.log("Set in src/features/checkout/utils/paymobPixel.ts:");
  console.log(`  PAYMOB_PIXEL_VERSION = "${version}"`);
  console.log(`  PAYMOB_PIXEL_INTEGRITY = "sha384-${sri}"`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
