// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { withCleanStop } from "../../../server/clean-stop.cjs";

let server: http.Server;
let agent: http.Agent;
/** Answers `/slow` after 300 ms and everything else at once, with the path it was asked. */
const start = async (options: { drainDelayMs: number; requestDrainMs: number }) => {
  server = http.createServer((req, res) => void setTimeout(() => res.end(req.url), req.url === "/slow" ? 300 : 0));
  agent = new http.Agent({ keepAlive: true });
  const clean = withCleanStop(server, options);
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  return clean;
};
const ask = (path: string) =>
  new Promise<{ status?: number; body?: string; connection?: string; error?: string }>((done) => {
    const { port } = server.address() as AddressInfo;
    http
      .get({ host: "127.0.0.1", port, path, agent }, (res) => {
        let body = "";
        res.on("data", (part) => (body += part)).on("end", () => done({ status: res.statusCode, body, connection: res.headers.connection }));
      })
      .on("error", (error: NodeJS.ErrnoException) => done({ error: error.code }));
  });
afterEach(() => {
  agent.destroy();
  server.closeAllConnections();
});

describe("a container that stops (636)", () => {
  it("is not ready, stays alive and still serves; then it takes nothing new", async () => {
    const { stop } = await start({ drainDelayMs: 200, requestDrainMs: 1_000 });
    expect(await ask("/api/health/ready")).toMatchObject({ status: 200, body: "/api/health" });
    const stopped = stop();
    expect(await ask("/api/health/ready")).toMatchObject({ status: 503, connection: "close" });
    expect(await ask("/api/health")).toMatchObject({ status: 200 });
    expect(await ask("/page?x=1")).toMatchObject({ status: 200, body: "/page?x=1", connection: "close" });
    expect(await stopped).toBe(true);
    server.once("error", () => undefined);
    expect(server.listening).toBe(false);
  });

  it.each(["header", "head"])("a forwarded answer closes its line too, also one already under way (%s)", async (way) => {
    // As Next's forwarder does it: the backend's own "keep-alive" is copied onto the answer.
    server = http.createServer((_req, res) =>
      setTimeout(() => {
        if (way === "header") res.setHeader("connection", "keep-alive");
        res.writeHead(200, way === "head" ? { Connection: "keep-alive" } : {});
        res.end("forwarded");
      }, 100),
    );
    agent = new http.Agent({ keepAlive: true });
    const { stop } = withCleanStop(server, { drainDelayMs: 300, requestDrainMs: 1_000 });
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    expect(await ask("/storefront/cart")).toMatchObject({ body: "forwarded", connection: "keep-alive" });
    const underWay = ask("/storefront/cart");
    await new Promise((done) => setTimeout(done, 30));
    const stopped = stop();
    expect(await underWay).toMatchObject({ body: "forwarded", connection: "close" });
    expect(await ask("/storefront/cart")).toMatchObject({ body: "forwarded", connection: "close" });
    expect(await stopped).toBe(true);
  });

  it("lets an open request finish, and cuts one that takes longer than allowed", async () => {
    const patient = await start({ drainDelayMs: 0, requestDrainMs: 2_000 });
    const slow = ask("/slow");
    await new Promise((done) => setTimeout(done, 50));
    expect(await patient.stop()).toBe(true);
    expect(await slow).toMatchObject({ status: 200, body: "/slow" });

    const strict = await start({ drainDelayMs: 0, requestDrainMs: 50 });
    const cut = ask("/slow");
    await new Promise((done) => setTimeout(done, 50));
    expect(await strict.stop()).toBe(false);
    expect(await cut).toMatchObject({ error: "ECONNRESET" });
  });

  it("silent lines do not hold up the stop", async () => {
    const { stop } = await start({ drainDelayMs: 0, requestDrainMs: 5_000 });
    server.keepAliveTimeout = 3_900_000;
    await Promise.all(Array.from({ length: 50 }, () => ask("/page")));
    const from = Date.now();
    expect(await stop()).toBe(true);
    expect(Date.now() - from).toBeLessThan(1_000);
  });

  it("is the same file in the website's and the admin's repository", () => {
    // Changed on purpose? Copy the file to the other repository and put the new sum into both tests.
    const file = readFileSync("server/clean-stop.cjs", "utf8").replaceAll("\r\n", "\n");
    expect(createHash("sha256").update(file).digest("hex")).toBe("14c6c348b64c1ece5a4282b4da142797424f9dd31e823af6b1994089f546f658");
  });

  it("the image loads it, keeps lines longer than the ingress, and stops within Azure's 30 seconds", () => {
    const image = readFileSync("Dockerfile", "utf8");
    expect(image).toMatch(/CMD \["node",.*"-r", "\.\/clean-stop\.cjs",.*"server\.js"\]/);
    // Envoy keeps a silent line for an hour.
    expect(Number(/KEEP_ALIVE_TIMEOUT=(\d+)/.exec(image)?.[1])).toBeGreaterThan(3_600_000);
    const source = readFileSync("server/clean-stop.cjs", "utf8");
    const waits = [...source.matchAll(/process\.env\.SHUTDOWN_\w+, ([\d_]+)\)/g)].map(([, ms]) => Number(ms.replaceAll("_", "")));
    expect(waits).toHaveLength(2);
    expect(waits[0] + waits[1]).toBeLessThan(30_000);
  });
});
