import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { CheckoutFields } from "../../types/checkout";
import { checkoutFieldRules } from "../../utils/checkoutFields";
import { CheckoutDelivery } from "./CheckoutDelivery";

vi.mock("@/lib/google/PlacesAddressInput", () => ({ PlacesAddressInput: () => null }));
vi.mock("@/components/ui/PhoneNumberField", () => ({ PhoneNumberField: () => null }));

const base = {
  shipping: { address1: "" } as never,
  bind: () => ({ value: "", onChange: vi.fn() }),
  onRegion: vi.fn(),
  onPhone: vi.fn(),
  onAddress1: vi.fn(),
  onPlace: vi.fn(),
};
const usual: CheckoutFields = { email: "REQUIRED", company: "HIDDEN", addressLine2: "OPTIONAL", postalCode: "AUTOMATIC" };

function form(fields: CheckoutFields | null, countryCode = "GB", more: Record<string, unknown> = {}) {
  const { container } = render(
    <CheckoutDelivery
      {...base}
      regionSet={null}
      countryCode={countryCode}
      rules={checkoutFieldRules(fields, { countryCode, severalCountries: false })}
      {...more}
    />,
  );
  return Object.fromEntries(
    ["delCompany", "delAddr2", "delPostal"].map((name) => {
      const input = container.querySelector<HTMLInputElement>(`input[name="${name}"]`);
      return [name, input ? (input.required ? "required" : "optional") : "absent"];
    }),
  );
}

describe("delivery fields set in the admin (ST-06)", () => {
  it("with nothing set, or an older backend, the form is the one it always was", () => {
    const before = { delCompany: "absent", delAddr2: "optional", delPostal: "optional" };
    expect(form(null)).toEqual(before);
    expect(form(usual)).toEqual(before);
    expect(form(usual, "AE")).toEqual({ ...before, delPostal: "absent" });
  });

  it("asks for what the market requires", () => {
    const strict: CheckoutFields = { email: "REQUIRED", company: "REQUIRED", addressLine2: "REQUIRED", postalCode: "REQUIRED" };
    expect(form(strict)).toEqual({ delCompany: "required", delAddr2: "required", delPostal: "required" });
    // No postcodes in the UAE: never asked for, whatever the rule.
    expect(form(strict, "AE").delPostal).toBe("absent");
  });

  it("leaves out a hidden second address line", () => {
    expect(form({ ...usual, addressLine2: "HIDDEN" }).delAddr2).toBe("absent");
  });

  it("with a country's own address format, asks for line 2 only when its parts can leave it empty", () => {
    const set = (required: boolean) => ({
      countryCode: "KW",
      kind: "GOVERNORATE",
      regions: ["Hawalli"],
      aliases: {},
      format: [{ key: "block", required: true }, { key: "building", required }],
    });
    const strict: CheckoutFields = { ...usual, addressLine2: "REQUIRED" };
    expect(form(strict, "KW", { regionSet: set(true) }).delAddr2).toBe("absent");
    expect(form(strict, "KW", { regionSet: set(false) }).delAddr2).toBe("required");
    expect(form(strict, "KW", { regionSet: set(false), parts: { building: "7" } }).delAddr2).toBe("absent");
  });
});
