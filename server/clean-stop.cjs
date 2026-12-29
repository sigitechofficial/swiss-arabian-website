/* eslint-disable @typescript-eslint/no-require-imports -- loaded with `node -r` before the standalone server (CommonJS), outside the app bundle. */
/**
 * How this container keeps lines open and how it stops (635, 636). Loaded before Next's standalone server (`node -r`).
 * The same file lives in the website's and the admin's repository: change both.
 *
 * Stop. On SIGTERM Next closes its door at once, while Azure's ingress still sends people here for some seconds: they got
 * 503. Here, as in our backend (graceful-shutdown.ts):
 * 1. `/api/health/ready` answers 503 and every answer says "Connection: close"; everything is still served. `/api/health`
 *    (is the process alive) stays 200, so a stopping copy is taken out of the traffic and not killed;
 * 2. after SHUTDOWN_DRAIN_DELAY_MS (10 s) no new lines, silent ones are closed, open requests get
 *    SHUTDOWN_REQUEST_DRAIN_MS (17 s);
 * 3. exit. Together 27 s: inside Azure's default grace period of 30 s. Raise the second one only together with it.
 *
 * Lines. A line that is silent is closed by whoever waits less. When that is us, a request sent in that moment is lost
 * (ECONNRESET, or 503 from the ingress). Next takes KEEP_ALIVE_TIMEOUT from the environment (Dockerfile); here the server
 * waits half a minute longer than it tells the other side.
 */
"use strict";

const http = require("node:http");

const READY_PATH = "/api/health/ready";
const LIVE_PATH = "/api/health";
const KEEP_ALIVE_BUFFER_MS = 30_000;

function milliseconds(value, fallback) {
  const parsed = Number(value);
  return value !== undefined && value !== "" && Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Says "Connection: close" while the answer is written, not before: Next's forwarder copies the backend's own
 * "Connection: keep-alive" over a header set earlier, and the ingress would go on using the line. So an answer that was
 * already under way when the stop began says it too.
 */
function closeLineWhenStopping(res, isStopping) {
  const writeHead = res.writeHead;
  res.writeHead = function (...args) {
    if (isStopping()) {
      this.setHeader("Connection", "close");
      const headers = args.find((arg, index) => index > 0 && arg && typeof arg === "object" && !Array.isArray(arg));
      for (const name of Object.keys(headers ?? {})) if (name.toLowerCase() === "connection") delete headers[name];
    }
    return writeHead.apply(this, args);
  };
}

/** Puts the two rules above on one HTTP server. `stop` resolves when it has stopped; false: open requests were cut. */
function withCleanStop(server, options = {}) {
  const drainDelayMs = options.drainDelayMs ?? milliseconds(process.env.SHUTDOWN_DRAIN_DELAY_MS, 10_000);
  const requestDrainMs = options.requestDrainMs ?? milliseconds(process.env.SHUTDOWN_REQUEST_DRAIN_MS, 17_000);
  let stopping = null;
  server.keepAliveTimeoutBuffer = KEEP_ALIVE_BUFFER_MS;

  const emit = server.emit;
  server.emit = function (event, req, res, ...rest) {
    if (event === "request") {
      closeLineWhenStopping(res, () => stopping !== null);
      const [path] = String(req.url).split("?");
      if (path === READY_PATH) {
        if (stopping) {
          res.writeHead(503, { "content-type": "application/json", "cache-control": "no-store" });
          res.end('{"status":"stopping"}');
          return true;
        }
        // Ready is: the app itself answers.
        req.url = LIVE_PATH;
      }
    }
    return emit.call(this, event, req, res, ...rest);
  };

  const stop = () =>
    (stopping ??= (async () => {
      // `stopping` is set before anything waits: the next answer already says so.
      await sleep(drainDelayMs);
      const closed = new Promise((resolve) => server.close(() => resolve(true)));
      // Again and again: a line whose last answer was already under way falls silent later, and would stay for 65 minutes.
      const silent = setInterval(() => server.closeIdleConnections(), 100);
      const finished = await Promise.race([closed, sleep(requestDrainMs).then(() => false)]);
      clearInterval(silent);
      if (!finished) server.closeAllConnections();
      return finished;
    })());
  return { stop };
}

/** The first HTTP server this process opens is Next's; it stops on SIGTERM and SIGINT the way described above. */
function install() {
  // Next's own switch: it leaves the signals to us (nextjs.org/docs, "Manual graceful shutdowns").
  process.env.NEXT_MANUAL_SIG_HANDLE = "true";
  const listen = http.Server.prototype.listen;
  http.Server.prototype.listen = function (...args) {
    http.Server.prototype.listen = listen;
    const { stop } = withCleanStop(this);
    for (const signal of ["SIGTERM", "SIGINT"]) {
      process.once(signal, () => {
        console.log(JSON.stringify({ event: "shutdown_signal", signal }));
        void stop().then((finished) => {
          console.log(JSON.stringify({ event: "shutdown_http_closed", cut: !finished }));
          process.exit(0);
        });
      });
    }
    return listen.apply(this, args);
  };
}

if (require.main !== module && process.env.VITEST === undefined) install();

module.exports = { withCleanStop, install, READY_PATH };
