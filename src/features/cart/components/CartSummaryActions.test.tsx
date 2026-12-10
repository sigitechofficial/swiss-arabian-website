import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CartSummaryActions } from "./CartSummaryActions";

vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

const follows = (a: Element, b: Element) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

describe("bag summary actions (C52, C108)", () => {
  it("keeps the two buttons together and puts the late notes after both, in a spaced block", () => {
    render(
      <CartSummaryActions
        checkoutLabel="Proceed to checkout"
        checkoutDisabled={false}
        onCheckout={() => {}}
        continueLabel="Continue shopping"
        lateNotes={<p>Pay in 4 with Tabby</p>}
      />,
    );
    const checkout = screen.getByRole("button", {
      name: /proceed to checkout/i,
    });
    const keepShopping = screen.getByRole("link", {
      name: "Continue shopping",
    });
    const note = screen.getByText("Pay in 4 with Tabby");
    expect(follows(checkout, keepShopping)).toBe(true);
    expect(follows(keepShopping, note)).toBe(true);
    const block = note.closest("[data-cart-late-notes]");
    expect(block?.className).toContain("gap-3");
  });

  it("the bag page passes Tabby, Tamara and points only as late notes, never between or above the buttons", () => {
    const source = readFileSync(
      path.join(__dirname, "CartPageView.tsx"),
      "utf8",
    );
    const start = source.indexOf("lateNotes={");
    const end = source.indexOf("/>", source.indexOf("</>", start));
    expect(start).toBeGreaterThan(-1);
    for (const note of [
      "<CartTabbyPromo",
      "<CartTamaraPromo",
      "<EarnPreviewNote",
    ]) {
      const at = source.indexOf(note);
      expect(at, `${note} is in the bag page`).toBeGreaterThan(-1);
      expect(at > start && at < end, `${note} only inside lateNotes`).toBe(
        true,
      );
      expect(source.indexOf(note, at + 1), `${note} only once`).toBe(-1);
    }
  });
});
