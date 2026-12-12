import { afterEach, describe, expect, it } from "vitest";
import { markSession, sessionHintScript, SESSION_ATTRIBUTE } from "./sessionHint";

// The header knows "signed in" on the first paint (QA, 2026-12-12: "Sign in" flashed for a
// signed-in shopper on every page load). The head script reads only the readable companion cookie.
const COOKIE = "sa_signed_in_test";
const run = () => new Function(sessionHintScript(COOKIE))();
const clearCookies = () => {
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0]?.trim();
    if (name) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }
};

describe("the signed-in mark", () => {
  afterEach(() => {
    clearCookies();
    document.documentElement.removeAttribute(SESSION_ATTRIBUTE);
  });

  it("marks <html> before paint when the companion cookie says a session can be restored", () => {
    document.cookie = `other=1; path=/`;
    document.cookie = `${COOKIE}=1; path=/`;
    run();
    expect(document.documentElement.getAttribute(SESSION_ATTRIBUTE)).toBe("signed-in");
  });

  it("leaves it unmarked with no cookie, another value, or a cookie whose name only starts the same", () => {
    run();
    expect(document.documentElement.hasAttribute(SESSION_ATTRIBUTE)).toBe(false);
    document.cookie = `${COOKIE}=0; path=/`;
    document.cookie = `${COOKIE}_x=1; path=/`;
    run();
    expect(document.documentElement.hasAttribute(SESSION_ATTRIBUTE)).toBe(false);
  });

  it("follows the restored session afterwards (sign-in, sign-out)", () => {
    markSession(true);
    expect(document.documentElement.getAttribute(SESSION_ATTRIBUTE)).toBe("signed-in");
    markSession(false);
    expect(document.documentElement.hasAttribute(SESSION_ATTRIBUTE)).toBe(false);
  });

  it("puts nothing but the cookie's name in the script", () => {
    expect(sessionHintScript('x";alert(1);//')).toContain('"x\\";alert(1);//="');
  });
});
