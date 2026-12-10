import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/react";
import { afterEach } from "vitest";

/**
 * findBy… / waitFor wait up to 5 s (Testing Library's default is 1 s). Under the full suite's load
 * (one worker per CPU) a component's first data can take longer than 1 s to arrive, and a correct
 * test then failed (UAE-G380). The test time limit (vitest.config.ts) stays above this.
 */
configure({
  asyncUtilTimeout: 5_000,
  // The chat's screen-reader region repeats the last answer for screen readers (UAE-G249): text
  // queries find the answer where it is shown, once. Tests of that region query it by its selector.
  defaultIgnore: "script, style, [data-assistant-live]",
});

/**
 * Tests run as a local website (src/lib/config/runtime.ts): an explicit
 * environment and a backend address that is never reached (fetch is blocked
 * below). Without them the safe defaults apply: production, no backend.
 */
process.env.APP_ENV ??= "local";
process.env.API_BASE_URL ??= "http://api.test";
// Component tests run in a simulated browser: give it the page's settings.
if (typeof window !== "undefined") {
  window.__SITE_RUNTIME__ = { appEnv: "local", storefrontHost: "", localStorefronts: "" };
}

// jsdom does not implement layout APIs that every browser has. Stub them so
// components that scroll elements into view can render in tests.
if (typeof Element !== "undefined" && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = function scrollIntoView() {};
}
// Media queries answer "no" (a narrow screen with no pointer) unless a test sets its own.
if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}

/**
 * Unit tests never reach a real server. Without this, an unmocked request
 * goes to whatever API is configured locally (e.g. the dev backend on
 * :3002): its 401 ends the test session mid-test, and results depend on what
 * happens to be running on the machine. Tests that need HTTP mock it
 * (vi.mock of the service, or vi.stubGlobal("fetch", ...)).
 */
const blockedFetch: typeof fetch = (input) => {
  const url =
    typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  return Promise.reject(
    new TypeError(`Unmocked network request in a unit test: ${url}`),
  );
};
globalThis.fetch = blockedFetch;

// Restore the guard after tests that stub fetch with vi.stubGlobal.
afterEach(() => {
  if (globalThis.fetch !== blockedFetch && !("mock" in globalThis.fetch)) {
    globalThis.fetch = blockedFetch;
  }
});

// Browser storage survives between tests in the same file under jsdom;
// clear it so one test's saved state cannot change the next test.
afterEach(() => {
  if (typeof window !== "undefined") {
    window.localStorage.clear();
    window.sessionStorage.clear();
  }
});

/**
 * jsdom has no `<dialog>.showModal()` / `close()`. A minimal stand-in so components on the site's
 * ModalDialog render in tests: `open` reflects the state and `close` fires the "close" event.
 * Inertness and the top layer are the browser's own and are not simulated.
 */
if (typeof HTMLDialogElement !== "undefined" && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.show = function show(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
  // As browsers do: Escape asks the topmost open modal dialog to close ("cancel" event).
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape") return;
      const dialogs = document.querySelectorAll<HTMLDialogElement>("dialog[open]");
      const top = dialogs[dialogs.length - 1];
      if (!top) return;
      const cancel = new Event("cancel", { cancelable: true });
      if (top.dispatchEvent(cancel)) top.close();
    },
    true,
  );
}
