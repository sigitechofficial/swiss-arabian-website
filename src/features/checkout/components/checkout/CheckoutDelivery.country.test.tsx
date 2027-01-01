import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { toRegionSet } from "@/features/account/utils/addressRegions";
import { checkoutFieldRules } from "../../utils/checkoutFields";
import { CheckoutDelivery } from "./CheckoutDelivery";

vi.mock("@/lib/google/PlacesAddressInput", () => ({ PlacesAddressInput: () => null }));
vi.mock("@/components/ui/PhoneNumberField", () => ({ PhoneNumberField: () => null }));
vi.mock("@/lib/i18n/ShopLocaleProvider", async (original) => ({
  ...(await original<typeof import("@/lib/i18n/ShopLocaleProvider")>()),
  useShopLocale: () => "en",
}));

const base = {
  shipping: {} as never,
  bind: () => ({ value: "", onChange: vi.fn() }),
  onRegion: vi.fn(),
  onPhone: vi.fn(),
  onAddress1: vi.fn(),
  onPlace: vi.fn(),
  regionSet: null,
};

describe("checkout destination country (UAE-G825)", () => {
  it("asks a multi-country market's shopper for the country, from the market's list", () => {
    const { container } = render(
      <CheckoutDelivery
        {...base}
        countryCode="GB"
        destinations={["GB", "US", "DE"]}
        onDestination={vi.fn()}
        rules={checkoutFieldRules(null, { countryCode: "GB", severalCountries: true })}
      />,
    );
    expect(container.querySelector('[name="delCountry"]')).not.toBeNull();
    expect(screen.getAllByText("United Kingdom").length).toBeGreaterThan(0);
    // Cross-border delivery: the postcode is required where the country has one.
    expect(container.querySelector('input[name="delPostal"]')).toHaveAttribute("required");
  });

  it("every text field takes its direction from what is typed: all are inside the marked form (795)", () => {
    const { container } = render(<CheckoutDelivery {...base} countryCode="AE" />);
    const fields = container.querySelectorAll('input[type="text"], input:not([type])');
    expect(fields.length).toBeGreaterThan(1);
    for (const field of fields) expect(field.closest("[data-address-fields]")).not.toBeNull();
  });

  it("shows no country field for a one-country market, and keeps its postcode optional", () => {
    const { container } = render(<CheckoutDelivery {...base} countryCode="KW" />);
    expect(container.querySelector('[name="delCountry"]')).toBeNull();
    const postal = container.querySelector('input[name="delPostal"]');
    if (postal) expect(postal).not.toHaveAttribute("required");
  });

  it("the region and the postcode follow the country: Emirate in the UAE, State and ZIP code in the US", () => {
    const sets = {
      AE: toRegionSet({ countryCode: "AE", kind: "EMIRATE", regions: [{ name: "Dubai" }, { name: "Sharjah" }] }),
      US: toRegionSet({ countryCode: "US", kind: "STATE", regions: [{ name: "New York" }, { name: "Texas" }] }),
    };
    const form = (countryCode: "AE" | "US") => (
      <CheckoutDelivery
        {...base}
        countryCode={countryCode}
        regionSet={sets[countryCode]}
        destinations={["AE", "US"]}
        onDestination={vi.fn()}
        rules={checkoutFieldRules(null, { countryCode, severalCountries: true })}
      />
    );
    const { container, rerender } = render(form("AE"));
    const postal = () => container.querySelector<HTMLInputElement>('input[name="delPostal"]');
    const regions = () => [...container.querySelectorAll('select[name="delEmirate"] option')].map((option) => option.textContent);
    expect(screen.getByRole("combobox", { name: "Emirate" })).toBeInTheDocument();
    expect(regions()).toContain("Dubai");
    expect(postal()).toBeNull();

    rerender(form("US"));
    expect(screen.getByRole("combobox", { name: "State" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Emirate" })).toBeNull();
    expect(regions()).toContain("Texas");
    expect(regions()).not.toContain("Dubai");
    expect(postal()?.labels?.[0]).toHaveTextContent("ZIP code");
    expect(postal()).toBeRequired();

    rerender(form("AE"));
    expect(screen.getByRole("combobox", { name: "Emirate" })).toBeInTheDocument();
    expect(postal()).toBeNull();
  });
});
