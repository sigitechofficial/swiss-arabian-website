import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CheckoutDelivery } from "./CheckoutDelivery";
import { toRegionSet } from "@/features/account/utils/addressRegions";
import { buildAddressSnapshot } from "../../utils/addressSnapshot";

vi.mock("@/lib/google/PlacesAddressInput", () => ({ PlacesAddressInput: () => <input name="delAddr1" /> }));
vi.mock("@/components/ui/PhoneNumberField", () => ({ PhoneNumberField: () => null }));

const kuwait = toRegionSet({
  countryCode: "KW",
  kind: "GOVERNORATE",
  regions: [{ name: "Hawalli", areas: ["Salmiya", "Jabriya"] }],
  format: {
    fields: [
      { key: "area", required: true },
      { key: "block", required: true },
      { key: "street", required: true },
      { key: "avenue" },
      { key: "building", required: true },
      { key: "floor" },
      { key: "flat" },
    ],
  },
});

const empty = { fullName: "", phone: "", address1: "", address2: "", city: "", emirate: "", postalCode: "" };

describe("Kuwait address format at checkout (UAE-G827)", () => {
  it("asks the governorate, then area, block, street, avenue, building, floor and flat", () => {
    const { container } = render(
      <CheckoutDelivery
        email=""
        onEmail={vi.fn()}
        shipping={{ ...empty, emirate: "Hawalli" }}
        bind={() => ({ value: "", onChange: vi.fn() })}
        onRegion={vi.fn()}
        onPhone={vi.fn()}
        onAddress1={vi.fn()}
        onPlace={vi.fn()}
        countryCode="KW"
        regionSet={kuwait}
        parts={{}}
        onPart={vi.fn()}
      />,
    );
    const names = [...container.querySelectorAll("[name]")].map((el) => el.getAttribute("name"));
    const order = ["delEmirate", "delPart-area", "delPart-block", "delPart-street", "delPart-avenue", "delPart-building", "delPart-floor", "delPart-flat"];
    expect(order.map((name) => names.indexOf(name))).toEqual([...order.map((name) => names.indexOf(name))].sort((a, b) => a - b));
    expect(names).not.toContain("delAddr1");
    expect(container.querySelector('input[name="delPart-block"]')).toHaveAttribute("inputmode", "numeric");
    expect(container.querySelector('input[name="delPart-block"]')).toHaveAttribute("required");
    expect(container.querySelector('input[name="delPart-avenue"]')).not.toHaveAttribute("required");
  });

  it("keeps a prefilled address in the classic lines", () => {
    const { container } = render(
      <CheckoutDelivery
        email=""
        onEmail={vi.fn()}
        shipping={{ ...empty, address1: "Block 3, Street 12", emirate: "Hawalli" }}
        bind={() => ({ value: "", onChange: vi.fn() })}
        onRegion={vi.fn()}
        onPhone={vi.fn()}
        onAddress1={vi.fn()}
        onPlace={vi.fn()}
        countryCode="KW"
        regionSet={kuwait}
        parts={{}}
        onPart={vi.fn()}
      />,
    );
    expect(container.querySelector('[name="delAddr1"]')).not.toBeNull();
    expect(container.querySelector('[name="delPart-block"]')).toBeNull();
  });

  it("sends the parts as the stored lines", () => {
    const snapshot = buildAddressSnapshot(
      { ...empty, fullName: "A B", phone: "+96550000000", emirate: "Hawalli" },
      { countryCode: "KW", parts: { area: "Salmiya", block: "3", street: "12", building: "7", flat: "5" } },
    );
    expect(snapshot).toMatchObject({ address1: "Block 3, Street 12", address2: "Building 7, Flat 5", city: "Salmiya", province: "Hawalli" });
  });
});
