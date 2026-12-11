import { createRequire } from "node:module";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const { collapseRepeatedLocation } = require("../../../server/location-guard.cjs") as {
  collapseRepeatedLocation: (value: unknown) => unknown;
};

// Next.js NEXT-4749: a render-time redirect sends Location twice ("/~UAE,/~UAE": QA-6, QA-24).
describe("location guard", () => {
  it("collapses one address repeated", () => {
    expect(collapseRepeatedLocation("/~UAE,/~UAE")).toBe("/~UAE");
    expect(collapseRepeatedLocation("/~URD1/products/a, /~URD1/products/a")).toBe("/~URD1/products/a");
    expect(collapseRepeatedLocation(["/x", "/x"])).toBe("/x");
  });

  it("leaves every other address alone (commas are legal in addresses)", () => {
    expect(collapseRepeatedLocation("/search?tags=a,b")).toBe("/search?tags=a,b");
    expect(collapseRepeatedLocation("/a,/b")).toBe("/a,/b");
    expect(collapseRepeatedLocation("/a")).toBe("/a");
    expect(collapseRepeatedLocation(["/a", "/b"])).toEqual(["/a", "/b"]);
  });
});

describe("location guard on a real response", () => {
  it("sends one Location when a handler appends the same one twice", async () => {
    const server = http.createServer((_req, res) => {
      res.statusCode = 307;
      res.appendHeader("location", "/~UAE");
      res.appendHeader("location", "/~UAE");
      res.end();
    });
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const { port } = server.address() as AddressInfo;
    // Node's own client (the unit-test setup blocks fetch): the raw headers as sent.
    const res = await new Promise<http.IncomingMessage>((resolve) => http.get(`http://127.0.0.1:${port}/`, resolve));
    res.resume();
    server.close();
    expect(res.statusCode).toBe(307);
    // Raw headers: Node's parsed headers keep only the first Location, so duplicates show here.
    const raw = res.rawHeaders.filter((_, index) => index % 2 === 0 && res.rawHeaders[index].toLowerCase() === "location");
    expect(raw).toHaveLength(1);
    expect(res.headers.location).toBe("/~UAE");
  });
});
