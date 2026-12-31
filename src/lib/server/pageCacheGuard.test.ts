import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const { browserAsksEachTime } = require("../../../server/page-cache-guard.cjs") as {
  browserAsksEachTime: (value: unknown) => unknown;
};
const { getCacheControlHeader } = require("next/dist/server/lib/cache-control") as {
  getCacheControlHeader: (control: { revalidate: number | false; expire?: number }) => string;
};

const YEAR = 31_536_000;
const ASK = "public, max-age=0, s-maxage=300, must-revalidate";

describe("a browser asks for the newest page each time (page-cache-guard.cjs)", () => {
  it("rewrites the header Next.js writes for a saved page", () => {
    const written = getCacheControlHeader({ revalidate: 300, expire: YEAR });
    expect(written).toContain("stale-while-revalidate"); // without it this guard can go
    expect(browserAsksEachTime(written)).toBe(ASK);
    expect(browserAsksEachTime(getCacheControlHeader({ revalidate: false }))).toBe(
      `public, max-age=0, s-maxage=${YEAR}, must-revalidate`,
    );
  });

  it("leaves personal pages, files and own headers alone", () => {
    for (const value of [
      getCacheControlHeader({ revalidate: 0 }),
      "private, no-store",
      "no-store",
      "public, max-age=31536000, immutable",
      "public, max-age=60, s-maxage=300",
      undefined,
    ]) {
      expect(browserAsksEachTime(value)).toBe(value);
    }
  });

  describe("on a real response", () => {
    const saved = "s-maxage=300, stale-while-revalidate=31535700";
    const server = http.createServer((request, response) => {
      if (request.url === "/set") response.setHeader("Cache-Control", saved);
      if (request.url === "/head") response.writeHead(200, { "cache-control": saved });
      if (request.url === "/private") response.setHeader("Cache-Control", "private, no-store");
      response.end("ok");
    });
    let base = "";
    beforeAll(async () => {
      await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
      base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    });
    afterAll(() => new Promise((done) => server.close(done)));

    it.each([
      ["/set", ASK],
      ["/head", ASK],
      ["/private", "private, no-store"],
    ])("%s", async (path, expected) => {
      const answer = await new Promise<http.IncomingMessage>((done, fail) => {
        http.get(base + path, (response) => done(response.resume())).on("error", fail);
      });
      expect(answer.headers["cache-control"]).toBe(expected);
    });
  });

  it("is loaded by the image before the server", () => {
    const image = readFileSync("Dockerfile", "utf8");
    expect(image).toContain("/app/server/page-cache-guard.cjs ./page-cache-guard.cjs");
    expect(image).toMatch(/CMD \["node",.*"-r", "\.\/page-cache-guard\.cjs",.*"server\.js"\]/);
  });
});
