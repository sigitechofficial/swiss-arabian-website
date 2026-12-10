import { describe, expect, it } from "vitest";
import { createTranslator } from "@/lib/i18n/messages";
import en from "@/messages/en.json";
import { promotionConflictNotes } from "./conflictNotes";
import { sar } from "@/test/money";

const t = createTranslator("en", en);

describe("conflict notes in the bag", () => {
  it("names the offer that won and both savings (contract C4)", () => {
    const notes = promotionConflictNotes(
      [
        {
          code: "ATC20",
          reason: "BETTER_OFFER_APPLIED",
          winnerCode: "PD_BUY_3",
          winnerLabel: "Buy 3 Get 15% Off",
          winnerSaving: "146.25",
          offerSaving: "120",
        },
      ],
      t,
      "SAR",
    );
    expect(notes).toEqual([`ATC20 wasn’t applied: Buy 3 Get 15% Off saves you more (${sar("146.25")} vs ${sar("120.00")}).`]);
  });

  it("never says the winner saves more when the list order picked a smaller saving (12/38)", () => {
    const notes = promotionConflictNotes(
      [
        {
          code: "BOGO",
          reason: "BETTER_OFFER_APPLIED",
          winnerLabel: "E2E Trending 25% Off",
          winnerSaving: "303.75",
          offerSaving: "405",
        },
      ],
      t,
      "SAR",
    );
    expect(notes).toEqual([
      `BOGO wasn’t applied: only one of these offers can be used, and E2E Trending 25% Off applies to this bag (${sar("303.75")} vs ${sar("405.00")}).`,
    ]);
  });

  it("uses the winner's code when it has no name", () => {
    const notes = promotionConflictNotes(
      [{ code: "ATC20", winnerCode: "BOGO", winnerSaving: "325", offerSaving: "120" }],
      t,
      "SAR",
    );
    expect(notes[0]).toContain("BOGO saves you more");
  });

  it("keeps the old conflict note without winner facts, and skips other rejections", () => {
    expect(
      promotionConflictNotes(
        [
          { code: "ATC20", reason: "PROMOTION_CONFLICT" },
          { code: "SAVE100", reason: "MIN_ORDER" },
        ],
        t,
      ),
    ).toEqual(["Another offer didn’t combine with the one already on your bag."]);
  });

  it("says a gift was not added and which offer won, by the offers' names (gap 80)", () => {
    const names = new Map([
      ["GWP_FREE_EDGE", "Free EDGE with 2 or more items"],
      ["BXGY_1_1", "Buy 1 Get 1 Free"],
    ]);
    const notes = promotionConflictNotes(
      [
        {
          code: "GWP_FREE_EDGE",
          errorCode: "PROMOTION_CONFLICT",
          reason: "INCOMPATIBLE_OFFER",
          winnerCode: "BXGY_1_1",
          winnerLabel: "Buy 1 Get 1 Free",
          winnerSaving: "325.00",
        },
      ],
      t,
      "SAR",
      names,
    );
    expect(notes).toEqual(["Free EDGE with 2 or more items wasn’t added: Buy 1 Get 1 Free doesn’t combine with it."]);
  });

  it("names an automatic offer that lost by its name, not its internal code", () => {
    const notes = promotionConflictNotes(
      [
        {
          code: "PD_BUY_3_GET_15_OFF_MX8QOEQ8",
          errorCode: "PROMOTION_CONFLICT",
          reason: "BETTER_OFFER_APPLIED",
          winnerLabel: "Buy 1 Get 1 Free",
          winnerSaving: "325.00",
          offerSaving: "146.25",
        },
      ],
      t,
      "SAR",
      new Map([["PD_BUY_3_GET_15_OFF_MX8QOEQ8", "Buy 3 Get 15% Off"]]),
    );
    expect(notes[0]).toBe(`Buy 3 Get 15% Off wasn’t applied: Buy 1 Get 1 Free saves you more (${sar("325.00")} vs ${sar("146.25")}).`);
  });

  it("a gift blocked with no winner facts gets the quiet note, never a reason code", () => {
    expect(
      promotionConflictNotes([{ code: "GWP", reason: "EXCLUSIVE_OFFER", message: "EXCLUSIVE_OFFER" }], t),
    ).toEqual(["Another offer didn’t combine with the one already on your bag."]);
  });
});
