import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ocBadgeMark } from "./checkoutChrome";

/**
 * UAE-G1235: the order confirmation showed an empty check-mark circle. The mark rested hidden
 * (stroke-dashoffset 48) and only its animation drew it, so wherever the animation did not run (a
 * background tab, a screenshot) the circle stayed empty. The mark now rests drawn and the animation
 * draws it in from hidden.
 */
const css = fs.readFileSync(path.join(__dirname, "..", "app", "globals.css"), "utf8");

describe("the confirmation check mark", () => {
  it("rests drawn: no hidden offset on the mark itself", () => {
    expect(ocBadgeMark).not.toMatch(/stroke-dashoffset:\s*48/);
    expect(ocBadgeMark).toContain("animate-oc-draw");
  });

  it("is drawn in by the animation, hidden only while it waits to start", () => {
    expect(css).toMatch(/@keyframes oc-draw \{\s*from \{ stroke-dashoffset: 48; \}\s*to \{ stroke-dashoffset: 0; \}/);
    expect(css).toMatch(/--animate-oc-draw: oc-draw [^;]* backwards;/);
  });
});
