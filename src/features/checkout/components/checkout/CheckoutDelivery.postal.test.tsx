import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CheckoutDelivery } from "./CheckoutDelivery";

vi.mock("@/lib/google/PlacesAddressInput", () => ({ PlacesAddressInput: () => null }));
vi.mock("@/components/ui/PhoneNumberField", () => ({ PhoneNumberField: () => null }));

describe("checkout postal code (UAE-G379)", () => {
  it("takes letters too: no digits-only keyboard, whatever the market", () => {
    const { container } = render(
      <CheckoutDelivery
        email=""
        onEmail={vi.fn()}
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
});
