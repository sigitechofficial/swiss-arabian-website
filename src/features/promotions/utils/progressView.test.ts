import { describe, expect, it } from "vitest";
import type { ProgressMark, PromotionProgressRail } from "../types/promotions";
import { compactProgressView, rewardFill } from "./progressView";

const rail = (patch: Partial<PromotionProgressRail>): PromotionProgressRail => ({
  primary: null,
  primaryProgress: null,
  unlockedSummary: null,
  unlocked: [],
  secondary: [],
  marks: [],
  ...patch,
});
const line = (message: string, mechanic = "TIERED_SPEND") => ({ campaignCode: "C1", mechanic, message });
const mark = (state: ProgressMark["state"], patch: Partial<ProgressMark> = {}): ProgressMark => ({ label: "Step", detail: "", state, ...patch });

describe("compactProgressView (bag, bag page, checkout rail for every brand)", () => {
  it("shows nothing without progress", () => {
    expect(compactProgressView(null)).toEqual({ kind: "none" });
    expect(compactProgressView(rail({}))).toEqual({ kind: "none" });
  });

  it("all steps done with a 'saved' sentence: one banner", () => {
    expect(compactProgressView(rail({ primary: line("You saved 20%"), marks: [mark("complete")] }))).toEqual({
      kind: "saved",
      headline: "You saved 20%",
    });
    // A step still open, or 'add 1 more', keeps the steps.
    expect(compactProgressView(rail({ primary: line("You saved 20%"), marks: [mark("complete"), mark("current")] })).kind).toBe("rail");
    expect(compactProgressView(rail({ primary: line("You saved 10%. Add 1 more to save 20%") })).kind).toBe("rail");
  });

  it("C8: the next quantity tier in the secondary lines is the note, and keeps the saved banner off", () => {
    const nudge = line("Add 1 more item to get 20% off.", "QUANTITY");
    const view = compactProgressView(rail({ primary: line("You saved 15%"), secondary: [nudge] }));
    expect(view).toMatchObject({ kind: "rail", headline: "You saved 15%", note: "Add 1 more item to get 20% off." });
    // An unlocked offer's note still comes first; a QUANTITY primary is not repeated as the note.
    expect(compactProgressView(rail({ primary: line("Spend AED 50 more"), unlocked: [line("10% off applied")], secondary: [nudge] }))).toMatchObject({ note: "10% off applied" });
    expect(compactProgressView(rail({ primary: nudge, secondary: [line("Add 2 more items to get a free gift.", "QUANTITY")] }))).toMatchObject({ headline: nudge.message, note: null });
  });

  it("steps, reward steps or a meter, with one note that is not the free gift", () => {
    const view = compactProgressView(
      rail({
        primary: line("Add AED 50 to get a free gift"),
        primaryProgress: 40,
        marks: [mark("complete", { rewardType: "PERCENTAGE" }), mark("current", { rewardType: "FREE_GIFT" })],
        unlocked: [line("Free gift unlocked", "GWP"), line("10% off applied")],
      }),
    );
    expect(view).toMatchObject({ kind: "rail", headline: "Add AED 50 to get a free gift", rewardMarks: true, meter: null, note: "10% off applied" });
    // QA-128: an unlocked gift is reported (the rail names it), not dropped.
    expect(view).toMatchObject({ giftUnlocked: true });
    expect(compactProgressView(rail({ primary: line("Add AED 20 for free delivery"), primaryProgress: 60 }))).toMatchObject({ kind: "rail", meter: 60 });
    // "choose a delivery method" has nothing to measure
    expect(compactProgressView(rail({ primary: line("Choose a delivery method to see the offer"), primaryProgress: 0 }))).toMatchObject({ meter: null });
  });
});

describe("an unlocked free gift (QA-128)", () => {
  it("shows even when nothing else is pending, and keeps a saved banner from hiding it", () => {
    expect(compactProgressView(rail({ unlocked: [line("Your Free Gift.", "GWP")] }))).toMatchObject({
      kind: "rail",
      headline: null,
      giftUnlocked: true,
    });
    expect(
      compactProgressView(
        rail({ primary: line("You saved 15%"), marks: [mark("complete")], unlocked: [line("Your Free Gift.", "GWP")] }),
      ),
    ).toMatchObject({ kind: "rail", giftUnlocked: true });
  });

  it("is not reported when no gift was unlocked", () => {
    expect(compactProgressView(rail({ primary: line("Add AED 20 for free delivery") }))).toMatchObject({ giftUnlocked: false });
  });
});

describe("rewardFill", () => {
  it("moves between mark centres in step with the amount spent", () => {
    const marks = [mark("current", { threshold: "100", amountRemaining: "50" }), mark("next", { threshold: "200" })];
    expect(rewardFill(marks)).toBe(12.5);
    expect(rewardFill([mark("complete", { threshold: "100" }), mark("complete", { threshold: "200" })])).toBe(100);
    expect(rewardFill([mark("current")])).toBe(0);
  });
});
