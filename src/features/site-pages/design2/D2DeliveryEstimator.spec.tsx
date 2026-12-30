import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const days = vi.hoisted(() => vi.fn());
vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string, values?: Record<string, unknown>) => (key === "designPages.estimateDaysRange" && days(values), values?.place ? `(${values.place} time)` : `[${key}]`),
}));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => "en" }));
vi.mock("@/lib/seo/serverMarket", () => ({ loadServerMarkets: vi.fn() }));

import { D2DeliveryEstimator } from "./D2DeliveryEstimator";
import { marketPlaceName } from "./loadD2PolicyData";

const standard = { code: "STANDARD", name: "Standard", minDays: 1, maxDays: 3, fee: 15, freeFrom: 250, cutoff: "15:00" };
const props = { methods: [standard], currencyCode: "AED", methodHeading: "How?", whenHeading: "When will you order?", valueHeading: "Value", resultEyebrow: null };

describe("Design 2 delivery estimator", () => {
  it("says the cut-off times are the market's clock (\"When will you order? (UAE time)\")", () => {
    render(<D2DeliveryEstimator {...props} place="UAE" />);
    expect(screen.getByRole("group", { name: "When will you order? (UAE time)" })).toBeTruthy();
  });

  it("adds the wait for closed days, before and after the cut-off (ST-16)", () => {
    const words = (wait: { before: number; after: number }) => {
      const view = render(<D2DeliveryEstimator {...props} methods={[{ ...standard, wait }]} />);
      const read = () => days.mock.calls.at(-1)?.[0];
      const before = read();
      fireEvent.click(screen.getByRole("button", { name: "[designPages.afterCutoff]" }));
      const after = read();
      view.unmount();
      return [before, after];
    };
    expect(words({ before: 0, after: 0 })).toEqual([{ min: 1, max: 3 }, { min: 2, max: 4 }]);
    expect(words({ before: 0, after: 2 })).toEqual([{ min: 1, max: 3 }, { min: 4, max: 6 }]);
    expect(words({ before: 2, after: 2 })).toEqual([{ min: 3, max: 5 }, { min: 3, max: 5 }]);
  });

  it("shows the heading alone when the market's place is not known", () => {
    render(<D2DeliveryEstimator {...props} />);
    expect(screen.getByRole("group", { name: "When will you order?" })).toBeTruthy();
  });
});

describe("marketPlaceName", () => {
  it("uses the market's own name on English pages and the country's name in other languages", () => {
    const uae = { name: "UAE", countryCode: "AE" };
    expect(marketPlaceName(uae, "en")).toBe("UAE");
    expect(marketPlaceName(uae, "en-us")).toBe("UAE");
    expect(marketPlaceName(uae, "ar")).toBe(new Intl.DisplayNames(["ar"], { type: "region" }).of("AE"));
    expect(marketPlaceName({ name: "UAE", countryCode: null }, "ar")).toBe("UAE");
    expect(marketPlaceName(null, "en")).toBeNull();
  });
});
