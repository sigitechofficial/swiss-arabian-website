import { describe, expect, it } from "vitest";
import ar from "@/messages/ar.json";
import { createTranslator } from "@/lib/i18n/messages";
import type { PickupPointHours, PickupPointView } from "../types/pickupPoint";
import { pickupHoursToday, pickupPointLine } from "./pickupPointText";

const arabic = createTranslator("ar", ar as never);
const english = createTranslator("en", {});
const week: PickupPointHours[] = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
  weekday,
  closed: false,
  allDay: false,
  periods: [{ from: "12:00", to: "14:00" }, { from: "16:00", to: "23:09" }],
}));
const point = { name: "RedBox DBX-1", host: "زووم", address: "Al Ain - Dubai Rd، ند الشبا", city: "دبي" } as PickupPointView;

/** What stands directly in the sentence, each isolated part as "#": isolated parts never change the order of the rest. */
const outside = (text: string) => {
  let out = text;
  for (let before = ""; before !== out; ) {
    before = out;
    out = out.replace(/[\u2066-\u2068][^\u2066-\u2069]*\u2069/g, "#");
  }
  return out;
};

describe("a pickup point in words", () => {
  it("Arabic opening hours: every time stands in the sentence itself, so they read in order", () => {
    expect(outside(pickupHoursToday(week, arabic, "ar")!)).toBe("مفتوحة اليوم #–#، #–#");
  });

  it("an Arabic line with English parts keeps code, shop, street, district and city in order", () => {
    expect(outside(pickupPointLine(point, arabic))).toBe("#، زووم، #، ند الشبا، دبي");
  });

  it("English is as it was", () => {
    expect(pickupPointLine({ ...point, host: "Zoom", address: "Al Ain - Dubai Rd, Nad Al Sheba", city: "Dubai" }, english)).toBe(
      "RedBox DBX-1, Zoom, Al Ain - Dubai Rd, Nad Al Sheba, Dubai",
    );
  });
});
