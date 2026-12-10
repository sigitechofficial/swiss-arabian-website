/**
 * API types from the backend's OpenAPI document (UAE-G646).
 *
 *   npm run openapi:generate              write src/types/storeApi.generated.d.ts
 *   npm run openapi:generate -- --check   exit 1 if it is not what openapi/store-api.json gives
 *
 * openapi/store-api.json is written by the backend (`npm run openapi:export` there, offline):
 * never edit it here. When the backend changes a storefront route, re-export, then run this.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

const require = createRequire(import.meta.url);
const SOURCE = "openapi/store-api.json";
const TARGET = "src/types/storeApi.generated.d.ts";
const check = process.argv.includes("--check");

if (!existsSync(SOURCE)) {
  console.error(`${SOURCE} is missing: run npm run openapi:export in the backend.`);
  process.exit(1);
}

const openapiBin = path.join(path.dirname(require.resolve("openapi-typescript/package.json")), "bin", "cli.js");
const tmp = mkdtempSync(path.join(os.tmpdir(), "store-openapi-"));
const output = check ? path.join(tmp, "storeApi.generated.d.ts") : TARGET;

const result = spawnSync(process.execPath, [openapiBin, SOURCE, "-o", output], { stdio: check ? "pipe" : "inherit" });
if (result.error) throw result.error;
if (result.status !== 0) {
  process.stderr.write(result.stderr ?? "");
  process.exit(result.status ?? 1);
}

if (check) {
  const fresh = readFileSync(output, "utf8");
  const current = existsSync(TARGET) ? readFileSync(TARGET, "utf8") : "";
  rmSync(tmp, { recursive: true, force: true });
  if (fresh !== current) {
    console.error(`${TARGET} is out of date: run npm run openapi:generate.`);
    process.exit(1);
  }
  console.log(`${TARGET}: up to date`);
} else {
  rmSync(tmp, { recursive: true, force: true });
}
