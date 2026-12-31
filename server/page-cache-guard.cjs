/* eslint-disable @typescript-eslint/no-require-imports -- loaded with `node -r` before the standalone server (CommonJS), outside the app bundle. */
/**
 * A shopper's browser must ask for the newest page. Next.js sends every saved page with
 * "s-maxage=300, stale-while-revalidate=31535700" (one year). That is written for a CDN, but a
 * browser follows stale-while-revalidate too: it showed the copy of the LAST visit, however old,
 * and only fetched the new page for the visit after (Azure dev, 31 Dec 2026: pages of 22 December
 * with the old header, old prices and scripts of a release that is gone).
 *
 * So a page's header becomes "public, max-age=0, s-maxage=300, must-revalidate": the browser asks each time
 * (an unchanged page answers 304, without its content), and an edge may still keep it as long as
 * before. Our own server keeps serving the saved page while it makes a new one: that does not
 * depend on this header. `expireTime` in next.config would drop the year as well, but it also makes
 * the server let shoppers wait for each new page.
 *
 * Only a header Next.js wrote for a saved page is changed (it has s-maxage and no max-age).
 */
"use strict";

const http = require("node:http");

function isCacheControl(name) {
  return typeof name === "string" && name.toLowerCase() === "cache-control";
}

/** "s-maxage=300, stale-while-revalidate=31535700" -> the browser asks each time; others unchanged. */
function browserAsksEachTime(value) {
  if (typeof value !== "string") return value;
  const parts = value.split(",").map((part) => part.trim());
  const shared = parts.find((part) => /^s-maxage=\d+$/i.test(part));
  if (!shared || parts.some((part) => /^(max-age=|private$|no-store$|no-cache$)/i.test(part))) return value;
  return `public, max-age=0, ${shared}, must-revalidate`;
}

function install(Response = http.ServerResponse) {
  if (Response.prototype.__pageCacheGuard) return;
  Object.defineProperty(Response.prototype, "__pageCacheGuard", { value: true });
  const setHeader = Response.prototype.setHeader;
  Response.prototype.setHeader = function (name, value) {
    return setHeader.call(this, name, isCacheControl(name) ? browserAsksEachTime(value) : value);
  };
  const writeHead = Response.prototype.writeHead;
  Response.prototype.writeHead = function (...args) {
    const current = this.getHeader("cache-control");
    if (current !== undefined) setHeader.call(this, "cache-control", browserAsksEachTime(current));
    const headers = args.find((arg, index) => index > 0 && arg && typeof arg === "object" && !Array.isArray(arg));
    if (headers) {
      for (const key of Object.keys(headers)) {
        if (isCacheControl(key)) headers[key] = browserAsksEachTime(headers[key]);
      }
    }
    return writeHead.apply(this, args);
  };
}

install();

module.exports = { browserAsksEachTime, install };
