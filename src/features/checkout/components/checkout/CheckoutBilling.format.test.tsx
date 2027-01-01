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
const show = (billing: typeof empty, regionSet: ReturnType<typeof toRegionSet>, countryCode: string, onPart = vi.fn()) =>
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

  it("an address given before, and a country without its own fields, keep the two lines", () => {
    expect(show({ ...empty, address1: "Block 3, Street 12" }, kuwait, "KW").querySelector('input[name="billAddr1"]')).not.toBeNull();
    const uae = toRegionSet({ countryCode: "AE", kind: "EMIRATE", regions: [{ name: "Dubai" }] });
    const root = show(empty, uae, "AE");
    expect(root.querySelector('input[name="billAddr1"]')).not.toBeNull();
    expect(root.querySelector('input[name="billPostal"]')).toBeNull();
  });
});
