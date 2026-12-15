import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import { ShopLocaleProvider } from "@/lib/i18n/ShopLocaleProvider";
import type { ShopLocale } from "@/lib/i18n/locales";
import { MoneySummary } from "./MoneySummary";

afterEach(cleanup);

/**
 * While a bag change at checkout is worked out (QA-72), every figure keeps its last value under the
 * moving sweep: the shopper sees the totals being recalculated, not faded text.
 */
describe("MoneySummary while the totals are recalculated", () => {
  function renderSummary(busy: boolean) {
    return render(
      <ShopLocaleProvider locale={"en" as ShopLocale} messages={en}>
        <MoneySummary
          className="checkout-totals"
          surface="checkout"
          currency="AED"
          busy={busy}
          subtotal={550}
          discount={55}
          shipping={0}
          shippingDiscount={0}
          tax={23.57}
          taxIncluded
          total={495}
          totalSavings={165}
        />
      </ShopLocaleProvider>,
    );
  }

  it("sweeps every figure (subtotal, shipping, VAT, total, savings), keeping its value", () => {
    const { container } = renderSummary(true);
    const figures = [...container.querySelectorAll("dd")];
    expect(figures.length).toBeGreaterThanOrEqual(5);
    for (const figure of figures) {
      expect(figure.querySelector('[data-testid="busy-sweep"]'), figure.textContent ?? "").not.toBeNull();
    }
    expect(container.textContent).toContain("495.00");
    expect(container.textContent).toContain("550.00");
  });

  it("no sweep once the totals are known", () => {
    const { container } = renderSummary(false);
    expect(container.querySelector('[data-testid="busy-sweep"]')).toBeNull();
  });
});
