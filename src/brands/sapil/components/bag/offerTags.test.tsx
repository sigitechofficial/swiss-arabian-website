import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// QA-132 (tester, Sapil): a bag line in a bundle showed the bundle as its pill and again as an offer
// tag. The rule lives once, in the shared LineOfferTags (bundleOfferCodesFor); Sapil's tags wrap it.
vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => "en" }));

import { SapilLineOfferTags } from "./SapilOfferTags";

const snapshot = {
  v: 1,
  applied: [
    { kind: "AUTOMATIC", code: "ZEYN3", label: "Any 3 Zeyn 15% off", metadata: { setBundle: { lines: [{ ref: "l1", sku: "Z1" }] } } },
    { kind: "AUTOMATIC", code: "LADDER", label: "Spend more save more" },
  ],
  lineAllocations: [
    {
      ref: "l1",
      sku: "Z1",
      parts: [
        { code: "ZEYN3", label: "Any 3 Zeyn 15% off", amount: "15.75" },
        { code: "LADDER", label: "Spend more save more", amount: "5.00" },
      ],
    },
    { ref: "l2", sku: "X9", parts: [{ code: "ZEYN3", label: "Any 3 Zeyn 15% off", amount: "4.00" }] },
  ],
} as never;

describe("Sapil bag line offer tags (QA-132)", () => {
  afterEach(cleanup);

  it("leave out the bundle the line is part of (its pill names it); its other offers stay", () => {
    render(<SapilLineOfferTags snapshot={snapshot} line={{ cartItemId: "l1" }} currency="AED" />);
    expect(screen.queryByText("Any 3 Zeyn 15% off")).toBeNull();
    expect(screen.getByText("Spend more save more")).toBeTruthy();
  });

  it("keep an offer's tag on a line that is not in that bundle", () => {
    render(<SapilLineOfferTags snapshot={snapshot} line={{ cartItemId: "l2" }} currency="AED" />);
    expect(screen.getByText("Any 3 Zeyn 15% off")).toBeTruthy();
  });
});
