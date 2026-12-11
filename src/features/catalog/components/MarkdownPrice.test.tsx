import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => (key === "catalog.markdown.wasPrice" ? "Was" : key) }));

import { formatMoney } from "@/lib/format/money";
import { PromoPrice } from "./MarkdownPrice";

describe("PromoPrice (QA-70: never runs under a button next to it)", () => {
  it("draws both prices in one wrapping row, each price unbreakable", () => {
    const { container } = render(
      <PromoPrice price={100} promoPrice={80} markdown={null} currency="AED" className="text-sm" />,
    );
    const pair = container.querySelector("[data-promo-price-pair]") as HTMLElement;
    expect(pair).toBeTruthy();
    expect(pair.className).toContain("flex-wrap");
    expect(pair.className).toContain("max-w-full");
    // The caller's class styles the whole price.
    expect(pair.className).toContain("text-sm");

    const offer = pair.querySelector("[data-promo-price]") as HTMLElement;
    const was = pair.querySelector("s") as HTMLElement;
    // Offer price first, was-price after it (RTL flips the row, not the order).
    expect(pair.firstElementChild).toBe(offer);
    expect(offer.className).toContain("whitespace-nowrap");
    expect(was.className).toContain("whitespace-nowrap");
    expect(offer.querySelector("bdi")?.textContent).toBe(formatMoney(80, "AED"));
    expect(was.querySelector("bdi")?.textContent).toBe(formatMoney(100, "AED"));
    expect(offer.querySelector("bdi")?.getAttribute("dir")).toBe("ltr");
  });

  it("keeps the hidden was-label inside the relative <s> (QA-113: no page widening)", () => {
    const { container } = render(<PromoPrice price={100} promoPrice={80} markdown={null} currency="AED" />);
    const was = container.querySelector("s") as HTMLElement;
    expect(was.className).toContain("relative");
    expect(was.querySelector(".sr-only")?.textContent).toContain("Was");
  });

  it("no caller adds a margin to it (the gap spaces the prices; a margin would indent a wrapped line)", () => {
    const sources = import.meta.glob("/src/**/*.tsx", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
    const callers = Object.entries(sources).filter(([file, text]) => !file.includes(".test.") && text.includes("<PromoPrice "));
    expect(callers.length).toBeGreaterThan(0);
    for (const [file, text] of callers) {
      for (const call of text.match(/<PromoPrice [^>]*\/>/g) ?? []) expect(call, file).not.toMatch(/className="[^"]*\bm[se]-/);
    }
  });
});
