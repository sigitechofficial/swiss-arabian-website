import { describe, expect, it } from "vitest";
import { checkoutDelivery } from "./checkoutDelivery";

describe("the delivery line of the checkout summary (ST-45)", () => {
  it("is not free when the address has no delivery option", () => {
    expect(checkoutDelivery({ quoted: "0.00", options: 0, chosen: false, status: "ready" })).toEqual({ fee: null, unavailable: true });
  });

  it("has no figure while the options are still being read", () => {
    expect(checkoutDelivery({ quoted: "0.00", options: 0, chosen: false, status: "loading" })).toEqual({ fee: null, unavailable: false });
    expect(checkoutDelivery({ quoted: null, options: 2, chosen: false, status: "ready" })).toEqual({ fee: null, unavailable: false });
  });

  it("keeps the price of an option, free delivery included", () => {
    expect(checkoutDelivery({ quoted: "0.00", options: 1, chosen: true, status: "ready" })).toEqual({ fee: 0, unavailable: false });
    expect(checkoutDelivery({ quoted: "15.00", options: 0, chosen: true, status: "loading" })).toEqual({ fee: 15, unavailable: false });
  });
});
