import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

type Tamara = { publicKey: string | null; minAmount?: string; maxAmount?: string } | null;
let tamara: Tamara = null;

vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => "en" }));
vi.mock("@/lib/site/SiteIntegrationsProvider", () => ({
  useSiteIntegrations: () => ({ paymentPromos: { tabby: null, tamara } }),
}));
vi.mock("@/providers/MarketProvider", () => ({
  useOptionalMarket: () => ({ catalogContext: { countryCode: "AE" } }),
}));
vi.mock("@/features/payments/tabby/TabbyPromoSnippet", () => ({
  TabbyPromoSnippet: () => <div data-testid="tabby" />,
}));
vi.mock("@/features/checkout/components/TamaraWidget", () => ({
  TamaraWidget: () => <div data-testid="tamara-widget" />,
}));

import { PdpInstalments } from "./PdpInstalments";

const show = (price = 240) => render(<PdpInstalments price={price} currency="AED" />);

describe("pay-later lines above the buy row", () => {
  beforeEach(() => {
    tamara = null;
  });

  it("shows no Tamara line where the market has no Tamara", () => {
    show();
    expect(screen.getByTestId("tabby")).toBeInTheDocument();
    expect(screen.queryByTestId("tamara-widget")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows Tamara's own widget, after Tabby, when the market has its key", () => {
    tamara = { publicKey: "pk" };
    show();
    const widget = screen.getByTestId("tamara-widget");
    expect(
      screen.getByTestId("tabby").compareDocumentPosition(widget) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("without a key shows our line, which opens the schedule", () => {
    tamara = { publicKey: null };
    show();
    const line = screen.getByRole("button");
    expect(line.textContent).toContain("4 interest-free payments");
    fireEvent.click(line);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("shows nothing for a price outside what the market's Tamara accepts", () => {
    tamara = { publicKey: "pk", minAmount: "100", maxAmount: "2000" };
    show(80);
    expect(screen.queryByTestId("tamara-widget")).toBeNull();
  });
});
