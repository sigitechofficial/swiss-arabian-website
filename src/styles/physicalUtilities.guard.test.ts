import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { countPhysicalUtilities, physicalUtilitiesBySrcFile } from "@/test/physicalUtilities";

/**
 * UAE-G872: layout follows the reading direction. The physical left/right utilities left in
 * `physicalUtilities.baseline.json` are deliberate (a centring `left-1/2` with its translate, the
 * matching fades on both edges of a rail, drawn check marks and carets, confetti placed from
 * measured coordinates, the Latin wordmark's spacing). The counts only go down: a file may not gain
 * one, and a new file may not have one. Sapil's files are checked too (Sapil plan, 2026-12-11); its
 * deliberate ones: centring left-1/2 with its translate, symmetric left/right pairs (fades, insets),
 * the price-edit swing tag drawn as artwork (clip-path, rotation), card-logo circles, the play icon's
 * optical offset, and the words "right-hand" / "right-aligned" / "pr-video" in comments and names.
 */
const SRC = path.join(__dirname, "..");
const BASELINE = JSON.parse(
  readFileSync(path.join(__dirname, "physicalUtilities.baseline.json"), "utf8"),
) as Record<string, number>;

describe("layout uses logical sides, not left/right (UAE-G872)", () => {
  const current = physicalUtilitiesBySrcFile(SRC);

  it("no file has more physical left/right utilities than its baseline, and a new file has none", () => {
    const over = Object.entries(current)
      .filter(([file, count]) => count > (BASELINE[file] ?? 0))
      .map(([file, count]) => `${file}: ${count} (baseline ${BASELINE[file] ?? 0})`);
    expect(over).toEqual([]);
  });

  it("the baseline is lowered when they move to logical sides", () => {
    const stale = Object.entries(BASELINE)
      .filter(([file, count]) => (current[file] ?? 0) < count)
      .map(([file, count]) => `${file}: baseline ${count}, now ${current[file] ?? 0}`);
    expect(stale).toEqual([]);
  });

  it("counts utilities, not the words left-to-right or a logical start/end", () => {
    expect(countPhysicalUtilities('className="left-3 mr-2 text-right border-l rounded-tr-lg"')).toBe(5);
    expect(countPhysicalUtilities('className="start-3 me-2 text-end border-s" // left-to-right')).toBe(0);
  });
});
