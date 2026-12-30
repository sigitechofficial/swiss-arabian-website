import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * One overlay system (owner 2026-12-12, _reports/qa-plans/overlays-one-system-plan-2026-12-12.md):
 * every modal, sheet and decision on the site is one of the shared pieces in components/ui:
 * ContentModal, BottomSheet, SideSheet, DecisionDialog / DecisionCard, all on ModalDialog (the one
 * behaviour: page behind inert, focus kept inside and returned, Escape and Back close).
 *
 * This guard fails when a file outside the allowed list opens its own <dialog>, calls showModal(),
 * renders ModalDialog directly, marks something role="dialog" / aria-modal, or draws a hand-made
 * full-screen backdrop in a fixed colour. Baseline 0: a new overlay uses a shared piece, or is
 * added here with its reason.
 */
const SRC = path.join(__dirname, "..");

/** Files that may build overlays themselves, each with its reason. */
const ALLOWED: Record<string, string> = {
  "components/ui/ModalDialog.tsx": "the one behaviour every overlay is built on",
  "components/ui/ContentModal.tsx": "shared piece",
  "components/ui/BottomSheet.tsx": "shared piece",
  "components/ui/SideSheet.tsx": "shared piece",
  "components/ui/DecisionDialog.tsx": "shared piece (DecisionCard is a non-modal role=dialog card)",
  "brands/sapil/ui/Overlays.tsx":
    "Sapil's sliding panel stays mounted (slides out, keeps the bag's scroll, stays open across adds); it uses the shared lock and Back history",
  "brands/sapil/components/shell/SapilPhoneMenu.tsx": "renders the sliding panel above (useSlidingModal)",
  "components/layout/SearchOverlay.tsx":
    "the search dock's own animated design on ModalDialog (focus straight into the field)",
  "components/layout/navbar/NavbarSearchDropdown.tsx": "a non-modal suggestions popover under the search field",
  "brands/sapil/components/shell/SapilSearchDialog.tsx":
    "Sapil's search panel (under the header on laptops, full screen on phones) on ModalDialog, as SearchOverlay: focus straight into the field",
  "features/onsite/design/OnsiteDesignView.tsx":
    "file shared with the admin; the storefront passes ModalDialog in (modal prop), the admin keeps the native fallback",
  "features/onsite/components/OnsiteMessageView.tsx": "passes ModalDialog to the shared campaign drawing",
  "features/assistant/components/AssistantWidget.tsx": "the assistant's own panel (modal frame below, non-modal docked)",
  "features/assistant/components/AssistantPanelFrame.tsx": "the assistant's modal frame on ModalDialog",
};

const PATTERNS: { name: string; re: RegExp }[] = [
  { name: "<dialog>", re: /<dialog[\s>]/ },
  { name: "showModal()", re: /\.showModal\(/ },
  { name: "<ModalDialog> directly", re: /<ModalDialog[\s>]/ },
  { name: 'role="dialog"', re: /role=["'](?:alert)?dialog["']/ },
  { name: "aria-modal", re: /aria-modal=/ },
  { name: "hand-made backdrop", re: /fixed inset-0[^"`]*bg-\[(?:rgba|#)|bg-\[(?:rgba|#)[^"`]*fixed inset-0/ },
];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return files(full);
    return /\.(ts|tsx)$/.test(name) && !/\.(test|spec)\.tsx?$/.test(name) ? [full] : [];
  });
}

/** Code without its comments, so a comment naming `<dialog>` does not count. */
function code(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
}

describe("one overlay system (owner 2026-12-12)", () => {
  const all = files(SRC).map((file) => ({
    rel: path.relative(SRC, file).split(path.sep).join("/"),
    text: code(readFileSync(file, "utf8")),
  }));

  it("no overlay is built by hand outside the shared pieces", () => {
    const hits = all
      .filter((file) => !(file.rel in ALLOWED))
      .flatMap((file) => PATTERNS.filter((p) => p.re.test(file.text)).map((p) => `${file.rel}: ${p.name}`));
    expect(hits).toEqual([]);
  });

  it("every allowed file still exists and still needs its place on the list", () => {
    const stale = Object.keys(ALLOWED).filter((rel) => {
      const file = all.find((f) => f.rel === rel);
      return !file || !PATTERNS.some((p) => p.re.test(file.text));
    });
    expect(stale).toEqual([]);
  });
});
