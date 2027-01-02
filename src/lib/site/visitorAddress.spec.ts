// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VISITOR_ADDRESS_HEADER, nameVisitor, visitorAddress, visitorAddressSignature } from "./visitorAddress";

const SECRET = "a-shared-secret-of-at-least-32-characters";
const NOW = 1767350000_000;
const signedFor = (ip: string) => `v1;1767350000;${ip};${visitorAddressSignature(SECRET, "1767350000", ip)}`;

beforeEach(() => {
  vi.stubEnv("SITE_REVALIDATE_SECRET", SECRET);
  vi.stubEnv("TRUSTED_EDGE_IDS", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("the visitor the website names to the backend", () => {
  // The same line is in the backend's and the admin's tests: the three must sign alike.
  it("signs as the backend checks it", () => {
    expect(visitorAddressSignature(SECRET, "1767350000", "203.0.113.7")).toBe(
      "a969c8e1c235d51e4e48f54b931167373f2bcd7d79de5878ce5d021f2fc7b6da",
    );
  });

  it.each([
    ["behind Front Door, the one before Front Door's own", "fd-1", "203.0.113.7, 147.243.0.1", "203.0.113.7"],
    ["never what the visitor wrote", "fd-1", "8.8.8.8, 203.0.113.7, 147.243.0.1", "203.0.113.7"],
    ["without an edge, the last", "", "8.8.8.8, 203.0.113.7", "203.0.113.7"],
    ["a port and brackets left out", "", "203.0.113.7:51234", "203.0.113.7"],
    ["IPv6", "", "[2001:db8::7]:443", "2001:db8::7"],
    ["IPv4 written as IPv6", "", "::ffff:203.0.113.7", "203.0.113.7"],
    ["nobody: fewer proxies than expected", "fd-1", "147.243.0.1", null],
    ["nobody: no address", "", "unknown", null],
    ["nobody: nothing sent", "", "", null],
  ])("%s", (_what, edge, sent, expected) => {
    expect(visitorAddress(new Headers({ "x-forwarded-for": sent }), edge)).toBe(expected);
  });

  it("replaces a copy the browser sent, and carries Front Door's id", () => {
    vi.stubEnv("TRUSTED_EDGE_IDS", "FD-1,fd-2");
    const headers = new Headers({
      "x-forwarded-for": "203.0.113.7, 147.243.0.1",
      [VISITOR_ADDRESS_HEADER]: signedFor("8.8.8.8"),
    });
    nameVisitor(headers, headers, NOW);
    expect(headers.get(VISITOR_ADDRESS_HEADER)).toBe(signedFor("203.0.113.7"));
    expect(headers.get("x-azure-fdid")).toBe("fd-1");
  });

  it.each([
    ["no secret", "", "203.0.113.7"],
    ["a short secret", "short", "203.0.113.7"],
    ["no address", SECRET, "unknown"],
  ])("with %s sends no name, and no copy either", (_what, secret, address) => {
    vi.stubEnv("SITE_REVALIDATE_SECRET", secret);
    const headers = new Headers({ "x-forwarded-for": address, [VISITOR_ADDRESS_HEADER]: "v1;1;8.8.8.8;x" });
    expect(nameVisitor(headers).has(VISITOR_ADDRESS_HEADER)).toBe(false);
  });
});

/**
 * In production the website reaches the backend inside the hosting network. A call without Front
 * Door's id is refused there (403), and nobody would notice before production.
 */
it("every call of the website's server to the backend carries what its gate asks for", () => {
  const root = resolve(__dirname, "../..");
  // Run in the browser only: they call the website's own address.
  const browserOnly = ["lib/analytics/tracker.ts", "lib/auth/sessionRefresh.ts"];
  // The address itself, not a call.
  const settings = ["lib/config/env.ts", "lib/config/runtime.ts"];
  const files = readdirSync(root, { recursive: true, encoding: "utf8" })
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => /\.tsx?$/.test(file) && !/\.(spec|test)\.tsx?$/.test(file));
  const calling = files.filter((file) => /\bapiBaseUrl\b/.test(readFileSync(join(root, file), "utf8")));
  expect(calling.length).toBeGreaterThan(10);
  const without = calling.filter(
    (file) => !/backendGateHeaders\(\)|nameVisitor\(/.test(readFileSync(join(root, file), "utf8")),
  );
  expect(without.sort()).toEqual([...browserOnly, ...settings].sort());
});
