import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// One price from product page to bag (Azure dev 2026-12-18): the product page priced the oil at
// 32.00 (its 20% product discount); with Musk in the bag the 5% ladder saved more and the bag charged
// 38.00 with no word why. The line now says, in the server's words, which of its own product
// discounts is not added and why. Other skipped automatic offers stay silent (QA-82).
vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => "en" }));

import { LineOfferTags } from "./LineOfferTags";
import { productNotAddedNotes } from "../types/promotions";

const NOTE = "20% off perfume oils isn't added here: Spend more, save more saves you more on this bag (⃃13.50 vs ⃃8.00).";

const snapshot = {
  v: 1,
  applied: [{ kind: "AUTOMATIC", code: "LADDER", label: "Spend more, save more" }],
  lineAllocations: [
    { ref: "oil", sku: "ZHAB006101", parts: [{ code: "LADDER", label: "Spend more, save more", amount: "2.00" }] },
    { ref: "musk", sku: "MUSK74", parts: [{ code: "LADDER", label: "Spend more, save more", amount: "11.50" }] },
  ],
  rejected: [
    { code: "PD20", reason: "BETTER_OFFER_APPLIED", fromCode: false, lineRefs: ["oil"], message: NOTE },
    { code: "OTHER", reason: "BETTER_OFFER_APPLIED", fromCode: false, message: "A better offer is already applied." },
    { code: "WELCOME10", reason: "BETTER_OFFER_APPLIED", fromCode: true, lineRefs: ["oil"], message: "code note" },
  ],
} as never;

describe("a bag line's product discount that is not added", () => {
  afterEach(cleanup);

  it("is named on its own line, after the offer that was used", () => {
    const { container } = render(<LineOfferTags snapshot={snapshot} line={{ cartItemId: "oil" }} currency="AED" />);
    expect(screen.getByText(NOTE)).toBeTruthy();
    expect(container.textContent).toContain("Spend more, save more");
  });

  it("is not on another line, and no other skipped offer is listed (QA-82)", () => {
    const { container } = render(<LineOfferTags snapshot={snapshot} line={{ cartItemId: "musk" }} currency="AED" />);
    expect(container.textContent).not.toContain("isn't added");
    expect(container.textContent).not.toContain("A better offer is already applied.");
  });

  it("is left to the code field for a typed code", () => {
    expect(productNotAddedNotes(snapshot, { cartItemId: "oil" }).map((note) => note.code)).toEqual(["PD20"]);
  });

  it("shows even when the line has no offer of its own", () => {
    const bare = { ...(snapshot as object), lineAllocations: [] } as never;
    render(<LineOfferTags snapshot={bare} line={{ cartItemId: "oil" }} currency="AED" />);
    expect(screen.getByText(NOTE)).toBeTruthy();
  });

  it("is not shown on an order (it shows what the order got)", () => {
    const { container } = render(<LineOfferTags snapshot={snapshot} line={{ cartItemId: "oil" }} currency="AED" notAdded={false} />);
    expect(container.textContent).not.toContain("isn't added");
  });
});
