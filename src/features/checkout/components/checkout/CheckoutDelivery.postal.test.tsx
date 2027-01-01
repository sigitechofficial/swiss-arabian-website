import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { checkoutFieldRules, missingFromSavedAddress } from "../../utils/checkoutFields";
import { CheckoutDelivery } from "./CheckoutDelivery";

vi.mock("@/lib/google/PlacesAddressInput", () => ({ PlacesAddressInput: () => null }));
vi.mock("@/components/ui/PhoneNumberField", () => ({ PhoneNumberField: () => null }));

describe("checkout postal code (UAE-G379)", () => {
  it("takes letters too: no digits-only keyboard, whatever the market", () => {
    const { container } = render(
      <CheckoutDelivery
        shipping={{} as never}
        bind={() => ({ value: "", onChange: vi.fn() })}
        onRegion={vi.fn()}
        onPhone={vi.fn()}
        onAddress1={vi.fn()}
        onPlace={vi.fn()}
        countryCode="GB"
        regionSet={null}
      />,
    );
    const postal = container.querySelector('input[name="delPostal"]');
    expect(postal).not.toBeNull();
    expect(postal).not.toHaveAttribute("inputmode");
    expect(postal).toHaveAttribute("autocomplete", "postal-code");
  });

  it.each([
    ["asks for the postcode a chosen saved address lacks", true, true, true],
    ["does not ask when the saved address has one", true, false, false],
    ["does not ask when the delivery does not need one", false, true, false],
  ])("%s", (_name, severalCountries, savedAddressLacksPostal, shown) => {
    const rules = checkoutFieldRules(null, { countryCode: "GB", severalCountries });
    const { container } = render(
      <CheckoutDelivery
        shipping={{} as never}
        bind={() => ({ value: "", onChange: vi.fn() })}
        onRegion={vi.fn()}
        onPhone={vi.fn()}
        onAddress1={vi.fn()}
        onPlace={vi.fn()}
        countryCode="GB"
        regionSet={null}
        rules={rules}
        savedAddress={<p>Saved</p>}
        savedAddressLacks={missingFromSavedAddress(rules, { postalCode: savedAddressLacksPostal ? "" : "SW1A 1AA" })}
      />,
    );
    expect(Boolean(container.querySelector('input[name="delPostal"][required]'))).toBe(shown);
    expect(container.querySelector('input[name="delFirstName"]')).toBeNull();
  });
});
