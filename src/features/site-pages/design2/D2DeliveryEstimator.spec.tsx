import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string, values?: Record<string, unknown>) => (values?.place ? `(${values.place} time)` : `[${key}]`),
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
