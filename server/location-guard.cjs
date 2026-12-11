/* eslint-disable @typescript-eslint/no-require-imports -- loaded with `node -r` before the standalone server (CommonJS), outside the app bundle. */
/**
 * Guard for a Next.js bug (NEXT-4749, vercel/next.js #82117, still open in 16.3.x): a redirect()
 * or permanentRedirect() made while a page renders uncached sends its Location twice, which the
 * browser receives as one address joined by a comma ("/~UAE,/~UAE") and opens as "Page not found"
 * (Azure dev QA-6, QA-24, 2026-12-11). Loaded before the standalone server (`node -r`), it
 * collapses a Location that is exactly one address repeated into that address. Nothing else is
 * changed. Remove it once Next.js fixes the bug (the test in src/lib/server shows when).
 */
"use strict";

const http = require("node:http");

/** "/a,/a", "/a, /a" or ["/a", "/a"] -> "/a"; any other value unchanged. */
function collapseRepeatedLocation(value) {
  if (Array.isArray(value)) {
    const unique = [...new Set(value.map((item) => String(item).trim()))];
    return unique.length === 1 ? unique[0] : value;
  }
  if (typeof value !== "string") return value;
  const parts = value.split(",").map((part) => part.trim());
  if (parts.length < 2 || parts.some((part) => !part)) return value;
  return parts.every((part) => part === parts[0]) ? parts[0] : value;
}

function isLocation(name) {
  return typeof name === "string" && name.toLowerCase() === "location";
}

function install(Response = http.ServerResponse) {
  if (Response.prototype.__locationGuard) return;
  Object.defineProperty(Response.prototype, "__locationGuard", { value: true });
  const setHeader = Response.prototype.setHeader;
  Response.prototype.setHeader = function (name, value) {
    return setHeader.call(this, name, isLocation(name) ? collapseRepeatedLocation(value) : value);
  };
  const appendHeader = Response.prototype.appendHeader;
  if (typeof appendHeader === "function") {
    Response.prototype.appendHeader = function (name, value) {
      if (isLocation(name)) {
        const current = this.getHeader(name);
        if (current !== undefined) {
          return setHeader.call(this, name, collapseRepeatedLocation([].concat(current, value)));
        }
      }
      return appendHeader.call(this, name, value);
    };
  }
  const writeHead = Response.prototype.writeHead;
  Response.prototype.writeHead = function (...args) {
    const location = this.getHeader("location");
    if (location !== undefined) setHeader.call(this, "location", collapseRepeatedLocation(location));
    const headers = args.find((arg, index) => index > 0 && arg && typeof arg === "object" && !Array.isArray(arg));
    if (headers) {
      for (const key of Object.keys(headers)) {
        if (isLocation(key)) headers[key] = collapseRepeatedLocation(headers[key]);
      }
    }
    return writeHead.apply(this, args);
  };
}

install();

module.exports = { collapseRepeatedLocation, install };
