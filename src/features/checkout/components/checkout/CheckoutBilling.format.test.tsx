import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { toRegionSet } from "@/features/account/utils/addressRegions";
import { CheckoutBilling } from "./CheckoutBilling";

const empty = { fullName: "", phone: "", address1: "", address2: "", city: "", emirate: "", postalCode: "" };
const kuwait = toRegionSet({
  countryCode: "KW",
  kind: "GOVERNORATE",
  regions: [{ name: "Hawalli", areas: ["Salmiya"] }],
  format: { fields: [{ key: "area", required: true }, { key: "block", required: true }, { key: "street", required: true }] },
});
const show = (billing: typeof empty, regionSet: ReturnType<typeof toRegionSet>, countryCode: string, onPart = vi.fn(), postalRequired = false) =>
  render(
    <CheckoutBilling
      billingSame={false}
      onBillingSame={vi.fn()}
      billing={billing}
      bind={(field) => ({ value: (billing as Record<string, string>)[field] ?? "", onChange: vi.fn() })}
      onRegion={vi.fn()}
      onAddress1={vi.fn()}
      onPlace={vi.fn()}
      countryCode={countryCode}
      regionSet={regionSet}
      parts={{}}
      onPart={onPart}
      postalRequired={postalRequired}
    />,
  ).container;

describe("the billing address in the country's own fields", () => {
  it("Kuwait: area, block and street instead of the two lines", () => {
    const onPart = vi.fn();
    const root = show({ ...empty, emirate: "Hawalli" }, kuwait, "KW", onPart);
    expect(root.querySelector('input[name="billAddr1"]')).toBeNull();
    const area = root.querySelector<HTMLInputElement>('input[name="billPart-area"]');
    expect([...(area?.list?.options ?? [])].map((option) => option.value)).toEqual(["Salmiya"]);
    fireEvent.change(root.querySelector('input[name="billPart-block"]')!, { target: { value: "٣" } });
    expect(onPart).toHaveBeenCalledWith("block", "3");
  });

  it("the US asks for the ZIP code where delivery requires it", () => {
    const us = toRegionSet({ countryCode: "US", kind: "STATE", regions: [{ name: "New York" }] });
    const zip = show(empty, us, "US", vi.fn(), true).querySelector<HTMLInputElement>('input[name="billPostal"]');
    expect(zip).toBeRequired();
    expect(zip).toHaveAccessibleName("ZIP code");
    const matches = (value: string) => new RegExp(`^(?:${zip!.pattern})$`).test(value);
    expect(["94043", "94043-1351", "1000", "ABCDE"].map(matches)).toEqual([true, true, false, false]);
    // A country whose own format leaves the postcode out (Kuwait) is not asked for one twice over.
    expect(show(empty, kuwait, "KW", vi.fn(), true).querySelector('input[name="billPostal"]')).toBeNull();
  });

  it("an address given before, and a country without its own fields, keep the two lines", () => {
    expect(show({ ...empty, address1: "Block 3, Street 12" }, kuwait, "KW").querySelector('input[name="billAddr1"]')).not.toBeNull();
    const uae = toRegionSet({ countryCode: "AE", kind: "EMIRATE", regions: [{ name: "Dubai" }] });
    const root = show(empty, uae, "AE");
    expect(root.querySelector('input[name="billAddr1"]')).not.toBeNull();
    expect(root.querySelector('input[name="billPostal"]')).toBeNull();
  });
});
