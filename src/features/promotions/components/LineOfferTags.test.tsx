import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// QA-132 (tester, Sapil; SA had the same rule): a bag line in a bundle showed the bundle twice, as
// its pill and as an offer tag. One tag per offer per line: the bundle is named by the pill only.
vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => "en" }));

import { LineOfferTags, linesSaving } from "./LineOfferTags";
import { bundleOfferCodesFor } from "../utils/setBundlePresentation";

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
    { ref: "l2", sku: "X9", parts: [{ code: "LADDER", label: "Spend more save more", amount: "10.00" }] },
  ],
} as never;

describe("a bag line's offer tags", () => {
  afterEach(cleanup);

  it("leave out the bundle the line is part of, keep its other offers", () => {
    render(<LineOfferTags snapshot={snapshot} line={{ cartItemId: "l1" }} currency="AED" />);
    expect(screen.queryByText("Any 3 Zeyn 15% off")).toBeNull();
    expect(screen.getByText("Spend more save more")).toBeTruthy();
  });

  it("names only bundles the line is in", () => {
    expect(bundleOfferCodesFor(snapshot, { cartItemId: "l1" })).toEqual(["ZEYN3"]);
    expect(bundleOfferCodesFor(snapshot, { cartItemId: "l2" })).toEqual([]);
  });

  // Sapil drops ".00" from every price; its offer tags read "−AED 10", not "−AED 10.00" (owner 2026-12-14).
  it("write the amount in the brand's money format when one is given", () => {
    const { container } = render(
      <LineOfferTags snapshot={snapshot} line={{ cartItemId: "l2" }} currency="AED" format={(amount, currency) => `${currency}~${amount}`} />,
    );
    expect(container.textContent).toContain("−AED~10");
  });

  // Owner, 2026-12-25: the old and new price already show what one offer saved.
  it("name one offer without its amount where amounts are for several offers", () => {
    const { container } = render(<LineOfferTags snapshot={snapshot} line={{ cartItemId: "l2" }} currency="AED" amounts="several" />);
    expect(container.textContent).toBe("Spend more save more");
    expect(screen.getByRole("listitem", { name: "Spend more save more" })).toBeTruthy();
  });

  it("keep the amount there when the line has another offer, its bundle included", () => {
    const { container } = render(<LineOfferTags snapshot={snapshot} line={{ cartItemId: "l1" }} currency="AED" amounts="several" />);
    expect(container.textContent).toMatch(/^Spend more save more · −.*5\.00/);
  });

  it("still count the bundle in the lines' saving", () => {
    expect(linesSaving(snapshot)).toBeCloseTo(30.75);
  });
});
