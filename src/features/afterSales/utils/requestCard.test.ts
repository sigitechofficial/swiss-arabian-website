import { describe, expect, it } from "vitest";
import { englishTranslator as t } from "@/lib/i18n/messages";
import type { StorefrontExchangeSummaryView, StorefrontReturnSummaryView } from "../types/afterSales";
import { requestCardFacts, requestCardItems } from "./requestCard";

const ret = (over: Partial<StorefrontReturnSummaryView>) => over as StorefrontReturnSummaryView;
const exch = (over: Partial<StorefrontExchangeSummaryView>) => over as StorefrontExchangeSummaryView;

describe("return and exchange card", () => {
  it("names the item and what is sent instead, not its code", () => {
    const [line] = requestCardItems(
      exch({
        lines: [
          {
            name: "Oud 07",
            variantName: "50 ml",
            quantity: 1,
            replacement: { name: "Oud 07", variantName: "100 ml", sameItem: false },
          },
        ],
      }),
      t,
    );
    expect(line.name).toBe("Oud 07 · 50 ml");
    expect(line.detail).toContain("Instead: 100 ml");
  });

  it("does not repeat a variant that has the product's own name", () => {
    const lines = [{ name: "Oud 07", variantName: "OUD 07", quantity: 2, replacement: { name: "Oud 07", variantName: null, sameItem: true } }];
    const [line] = requestCardItems(exch({ lines }), t);
    expect(line.name).toBe("Oud 07");
    expect(line.detail).toContain("Instead: Same item");
  });

  it("tells the reason, tracking number and refund", () => {
    const facts = requestCardFacts(
      ret({
        declinedReason: "Item was used",
        trackingNumber: "TRK-1",
        refund: { amount: "90.00", currencyCode: "AED", completed: true },
      }),
      t,
    );
    expect(facts.map((f) => [f.key, f.label])).toEqual([
      ["declined", "Reason"],
      ["tracking", "Tracking number"],
      ["refund", "Refund"],
    ]);
    expect(facts[1].code).toBe(true);
    expect(facts[2].value).toContain("90");
  });

  it("shows nothing extra while there is nothing to tell (or an older API)", () => {
    expect(requestCardFacts(ret({ declinedReason: null, trackingNumber: null, refund: null }), t)).toEqual([]);
    expect(requestCardItems(ret({}), t)).toEqual([]);
  });
});
