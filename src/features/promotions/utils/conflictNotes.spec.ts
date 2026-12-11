import { describe, expect, it } from "vitest";
import { createTranslator } from "@/lib/i18n/messages";
import en from "@/messages/en.json";
import { betterOfferMessage } from "./conflictNotes";
import { sar } from "@/test/money";

const t = createTranslator("en", en);

// Only a code the shopper typed is answered, at the code field. The bag no longer lists offers it
// did not use (QA-82).
describe("the code field's answer when another offer is used", () => {
  it("names the offer that won and both savings (contract C4)", () => {
    const note = betterOfferMessage(
      {
        code: "ATC20",
        winnerCode: "PD_BUY_3",
        winnerLabel: "Buy 3 Get 15% Off",
        winnerSaving: "146.25",
        offerSaving: "120",
      },
      "SAR",
      t,
    );
    expect(note).toBe(`ATC20 wasn’t applied: Buy 3 Get 15% Off saves you more (${sar("146.25")} vs ${sar("120.00")}).`);
  });

  it("never says the winner saves more on an equal saving (QA-82)", () => {
    const note = betterOfferMessage(
      { code: "TEN", winnerLabel: "Spend 400 save 10%", winnerSaving: "59.88", offerSaving: "59.88" },
      "SAR",
      t,
    );
    expect(note).not.toContain("saves you more");
    expect(note).toContain("only one of these offers can be used");
  });

  it("uses the winner's code when it has no name", () => {
    const note = betterOfferMessage({ code: "ATC20", winnerCode: "BOGO", winnerSaving: "325", offerSaving: "120" }, "SAR", t);
    expect(note).toContain("BOGO saves you more");
  });

  it("says nothing without the winner and both savings", () => {
    expect(betterOfferMessage({ code: "ATC20", winnerCode: "BOGO" }, "SAR", t)).toBeNull();
  });
});
