import { describe, expect, it } from "vitest";
import { holdsSavedAddress, savedAccountAddressFields, savedAddressChoiceLabel } from "./checkoutPrefill";

const saved = {
  firstName: "Sara",
  lastName: "Ali",
  fullName: null,
  phoneE164: "+971501234567",
  address1: "Villa 14, Street 3",
  address2: null,
  city: "Dubai",
  province: "Dubai",
  postalCode: null,
};

describe("saved addresses at checkout (D146)", () => {
  it("a saved address becomes the delivery fields", () => {
    const fields = savedAccountAddressFields(saved, null);
    expect(fields).toMatchObject({ fullName: "Sara Ali", phone: "+971501234567", address1: "Villa 14, Street 3", city: "Dubai" });
  });

  it("the chooser shows a saved address as chosen only when the form holds it", () => {
    const fields = savedAccountAddressFields(saved, null);
    expect(holdsSavedAddress({ ...fields, address1: "villa 14, street 3 " }, fields)).toBe(true);
    expect(holdsSavedAddress({ ...fields, address1: "Office 2, Tower B" }, fields)).toBe(false);
  });

  it("reads as name, street, city", () => {
    expect(savedAddressChoiceLabel(saved)).toBe("Sara Ali, Villa 14, Street 3, Dubai");
  });
});
