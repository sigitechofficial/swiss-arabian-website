import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CheckoutDelivery } from "./CheckoutDelivery";
import { toRegionSet } from "@/features/account/utils/addressRegions";
import { buildAddressSnapshot } from "../../utils/addressSnapshot";
import { checkoutFieldRules } from "../../utils/checkoutFields";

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

  it("suggests the governorate's areas, and lets another one be typed", () => {
    const { container } = render(
      <CheckoutDelivery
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
    const area = container.querySelector<HTMLInputElement>('input[name="delPart-area"]');
    expect([...(area?.list?.options ?? [])].map((option) => option.value)).toEqual(["Salmiya", "Jabriya"]);
    expect(area).not.toHaveAttribute("pattern");
  });

  it("keeps a prefilled address in the classic lines", () => {
    const { container } = render(
      <CheckoutDelivery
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

describe("Saudi, Qatari and US addresses at checkout", () => {
  const show = (countryCode: string, set: ReturnType<typeof toRegionSet>, onPart = vi.fn()) => {
    const rules = checkoutFieldRules(null, { countryCode, severalCountries: false, format: set?.format });
    const { container } = render(
      <CheckoutDelivery
        shipping={empty}
        bind={() => ({ value: "", onChange: vi.fn() })}
        onRegion={vi.fn()}
        onPhone={vi.fn()}
        onAddress1={vi.fn()}
        onPlace={vi.fn()}
        countryCode={countryCode}
        regionSet={set}
        rules={rules}
        parts={{}}
        onPart={onPart}
      />,
    );
    return <T extends HTMLInputElement>(name: string) => container.querySelector<T>(`input[name="${name}"]`);
  };
  const saudi = toRegionSet({
    countryCode: "SA",
    kind: "REGION",
    regions: [
      { name: "Riyadh", areas: ["Riyadh", "Al Kharj"] },
      { name: "Makkah", areas: ["Jeddah"] },
    ],
    format: {
      fields: [
        { key: "city", required: true },
        { key: "district", required: true },
        { key: "street", required: true },
        { key: "building", required: true },
        { key: "additionalNumber" },
        { key: "postalCode", required: true },
        { key: "shortAddress" },
      ],
    },
  });

  it("Saudi Arabia: the National Address, with every region's cities until one is chosen", () => {
    const onPart = vi.fn();
    const field = show("SA", saudi, onPart);
    expect([...(field("delCity")?.list?.options ?? [])].map((option) => option.value)).toEqual([
      "Riyadh",
      "Al Kharj",
      "Jeddah",
    ]);
    expect(field("delPostal")).toHaveAttribute("required");
    expect(field("delPostal")).toHaveAttribute("pattern", "\\d{5}");
    expect(field("delPart-building")).toHaveAttribute("pattern", "\\d{4}");
    expect(field("delPart-shortAddress")).not.toHaveAttribute("required");
    fireEvent.change(field("delPart-building")!, { target: { value: "٨٢٢٨" } });
    expect(onPart).toHaveBeenLastCalledWith("building", "8228");
    fireEvent.change(field("delPart-shortAddress")!, { target: { value: "rrrd2929" } });
    expect(onPart).toHaveBeenLastCalledWith("shortAddress", "RRRD2929");
  });

  it("Qatar: zone, street and building, and no postcode", () => {
    const field = show(
      "QA",
      toRegionSet({
        countryCode: "QA",
        kind: "MUNICIPALITY",
        regions: [{ name: "Doha" }],
        format: { fields: [{ key: "city", required: true }, { key: "zone", required: true }, { key: "street", required: true }, { key: "building", required: true }] },
      }),
    );
    expect(field("delPart-zone")).toHaveAttribute("required");
    expect(field("delPostal")).toBeNull();
    expect(field("delCity")).not.toHaveAttribute("list");
  });

  it("the US: a ZIP code of 5 digits, or 9", () => {
    const zip = show("US", toRegionSet({ countryCode: "US", kind: "STATE", regions: [{ name: "New York" }] }))("delPostal");
    expect(zip?.labels?.[0]).toHaveTextContent("ZIP code");
    const accepted = new RegExp(`^(?:${zip?.pattern})$`);
    expect(["10001", "10001-1234", "1000", "ABCDE"].map((value) => accepted.test(value))).toEqual([true, true, false, false]);
  });

  it("sends Saudi parts as the stored lines", () => {
    expect(
      buildAddressSnapshot(
        { ...empty, fullName: "A B", phone: "+966500000000", emirate: "Riyadh", city: "Riyadh", postalCode: "12345" },
        { countryCode: "SA", parts: { district: "Al Olaya", street: "King Fahd Road", building: "8228", shortAddress: "RRRD2929" } },
      ),
    ).toMatchObject({
      address1: "District Al Olaya, King Fahd Road",
      address2: "Building 8228, Short address RRRD2929",
      city: "Riyadh",
      postalCode: "12345",
    });
  });
});
