import { describe, expect, it } from "vitest";
import { deliverableAddresses } from "./deliverableAddresses";

const one = (id: string, countryCode: string | null, isDefaultShipping = false, address1 = "Street 1") => ({ id, countryCode, address1, isDefaultShipping });
const ids = (list: { id: string }[]) => list.map((a) => a.id);

describe("the saved addresses a checkout offers (point 780)", () => {
  const book = [one("om", "OM"), one("ae-new", "ae"), one("ae-default", "AE", true), one("gb", "GB"), one("none", null)];

  it("a one-country market: its own country only, the default first", () => {
    expect(ids(deliverableAddresses(book, ["AE"]))).toEqual(["ae-default", "ae-new"]);
  });

  it("a default in another country is not offered: the newest fitting one leads", () => {
    expect(ids(deliverableAddresses([one("om", "OM", true), one("ae-1", "AE"), one("ae-2", "AE")], ["AE"]))).toEqual(["ae-1", "ae-2"]);
  });

  it("a market that delivers to several countries offers all of those", () => {
    expect(ids(deliverableAddresses(book, ["GB", "OM"]))).toEqual(["om", "gb"]);
  });

  it("never one without a street, also when it is the default (786)", () => {
    expect(ids(deliverableAddresses([one("country-only", "AE", true, " "), one("ae", "AE")], ["AE"]))).toEqual(["ae"]);
  });

  it("none when nothing fits, the market is not known yet or there is no address", () => {
    expect(deliverableAddresses(book, ["KW"])).toEqual([]);
    expect(deliverableAddresses(book, [""])).toEqual([]);
    expect(deliverableAddresses(book, [])).toEqual([]);
    expect(deliverableAddresses(undefined, ["AE"])).toEqual([]);
  });
});
