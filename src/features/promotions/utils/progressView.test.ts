import { describe, expect, it } from "vitest";
import type { ProgressMark, PromotionProgressRail } from "../types/promotions";
import { compactProgressView, goalPrimary, railTrack, rewardFill } from "./progressView";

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

  // Owner 2026-12-19: the SA bag asked for one gift three times; the Sapil card repeated it too.
  it("a gift offer whose gift waits to be chosen is not a goal: the bag's gift prompt asks for it", () => {
    const gift = line("Choose your free gift.", "GWP");
    expect(compactProgressView(rail({ primary: gift }), { giftToChoose: true })).toEqual({ kind: "none" });
    expect(goalPrimary(rail({ primary: gift }), { giftToChoose: true })).toBeNull();
    // Another offer's goal stays, and so does the gift offer while its gift is still to be earned.
    expect(compactProgressView(rail({ primary: line("Spend AED 50 more") }), { giftToChoose: true })).toMatchObject({ headline: "Spend AED 50 more" });
    expect(compactProgressView(rail({ primary: gift }))).toMatchObject({ kind: "rail", headline: "Choose your free gift." });
    expect(goalPrimary(rail({ primary: gift }))).toBe(gift);
  });

  it("C8: an offer waiting for more pieces is its own goal, not a note, and keeps the saved banner off", () => {
    const nudge = line("Add 1 more item to get 20% off.", "QUANTITY");
    const view = compactProgressView(rail({ primary: line("You saved 15%"), secondary: [nudge] }));
    expect(view).toMatchObject({ kind: "rail", headline: "You saved 15%", note: null, quantityGoal: nudge });
    // Owner 2026-12-23: under a bundle's steps "Add 1 more item to get 1 free." read as the bundle's.
    const bundle = compactProgressView(rail({ primary: line("Save 20% on the bundle", "SET_BUNDLE"), marks: [mark("complete"), mark("current")], secondary: [nudge] }));
    expect(bundle).toMatchObject({ note: null, quantityGoal: nudge });
    // An unlocked offer's note stays; a QUANTITY primary is not repeated.
    expect(compactProgressView(rail({ primary: line("Spend AED 50 more"), unlocked: [line("10% off applied")], secondary: [nudge] }))).toMatchObject({ note: "10% off applied", quantityGoal: nudge });
    expect(compactProgressView(rail({ primary: nudge, secondary: [line("Add 2 more items to get a free gift.", "QUANTITY")] }))).toMatchObject({ headline: nudge.message, note: null, quantityGoal: null });
    // Only the nudge: drawn once, as the goal.
    expect(compactProgressView(rail({ secondary: [nudge] }))).toMatchObject({ kind: "rail", headline: null, note: null, quantityGoal: nudge });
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
  const tiers = (states: Array<ProgressMark["state"]>, remaining?: string) =>
    states.map((state, index) =>
      mark(state, { threshold: String((index + 1) * 100), ...(state === "current" && remaining ? { amountRemaining: remaining } : {}) }),
    );

  it("is 0 before the first step and at its end once every step is reached", () => {
    expect(rewardFill(tiers(["current", "next"], "50"))).toBe(0);
    expect(rewardFill(tiers(["complete", "complete"]))).toBe(100);
    expect(rewardFill([mark("current")])).toBe(0);
  });

  it("stops at the circle reached, never past it (review R-L31), for 2, 3 and 4 steps", () => {
    // Step 1 just reached: the fill ends on circle 1 exactly.
    expect(rewardFill(tiers(["complete", "current"], "100"))).toBe(0);
    expect(rewardFill(tiers(["complete", "current", "next"], "100"))).toBe(0);
    // Halfway from step 2 to step 3 of 3: halfway along the second gap.
    expect(rewardFill(tiers(["complete", "complete", "current"], "50"))).toBe(75);
    // Step 2 of 4 reached exactly: one third of the track.
    expect(rewardFill(tiers(["complete", "complete", "current", "next"], "100"))).toBeCloseTo(100 / 3);
  });

  it("puts the track between the first and last circle centres", () => {
    expect(railTrack(2)).toEqual({ edge: 25, span: 50 });
    expect(railTrack(4)).toEqual({ edge: 12.5, span: 75 });
  });
});
