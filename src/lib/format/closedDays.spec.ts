import { describe, expect, it } from "vitest";
import { loadMessages, createTranslator } from "@/lib/i18n/messages";
import { minutesToCutoff, parseOrderCutoff } from "@/features/catalog/utils/orderCutoff";
import { closedDaysWait, leavesOnText, parseClosedDays, waitsAroundCutoff } from "./closedDays";

const timeZone = "Asia/Dubai";
/** Sundays, and Friday 1 January 2027. */
const closed = parseClosedDays({ weekdays: [7], dates: [{ from: "2027-01-01", to: "2027-01-01" }], timeZone });
const cutoff = { time: "14:00", weekdays: [], timeZone };
const at = (iso: string) => new Date(iso);

describe("closed days (ST-16), the same rule as the server's", () => {
  it("nothing closed, or an answer that cannot be read: nothing changes", () => {
    for (const raw of [null, undefined, {}, { weekdays: [], dates: [], timeZone }, { weekdays: [7] }, { weekdays: [9], timeZone }]) {
      expect(parseClosedDays(raw)).toBeNull();
    }
    expect(closedDaysWait(null, at("2027-01-01T08:00:00Z"))).toEqual({ extraDays: 0, leavesOn: null });
  });

  it("an order placed on a closed day leaves on the next open day of the market's clock", () => {
    expect(closedDaysWait(closed, at("2027-01-01T08:00:00Z"))).toEqual({ extraDays: 1, leavesOn: "2027-01-02" });
    // 22:00 UTC on Thursday is already Friday in Dubai.
    expect(closedDaysWait(closed, at("2026-12-31T22:00:00Z")).leavesOn).toBe("2027-01-02");
    expect(closedDaysWait(closed, at("2026-12-31T08:00:00Z")).extraDays).toBe(0);
  });

  it("after the last time to order, tomorrow is the day that counts", () => {
    expect(closedDaysWait(closed, at("2026-12-31T11:00:00Z"), cutoff)).toEqual({ extraDays: 1, leavesOn: "2027-01-02" });
    expect(waitsAroundCutoff(closed, at("2026-12-31T08:00:00Z"))).toEqual({ before: 0, after: 1 });
    expect(waitsAroundCutoff(closed, at("2027-01-01T08:00:00Z"))).toEqual({ before: 1, after: 1 });
  });

  it("no “order within … for dispatch today” on a closed day", () => {
    const raw = { time: "14:00", timeZone };
    expect(minutesToCutoff(parseOrderCutoff(raw, closed)!, at("2027-01-01T08:00:00Z"))).toBeNull();
    expect(minutesToCutoff(parseOrderCutoff(raw, closed)!, at("2027-01-02T08:00:00Z"))).toBe(120);
  });

  it("names the day in the page's language, with the digits prices use", async () => {
    const say = async (locale: "en" | "ar" | "fr") =>
      leavesOnText("2027-01-03", createTranslator(locale, await loadMessages(locale)), locale);
    expect(await say("en")).toMatch(/^Orders leave on Sunday/);
    expect(await say("fr")).toBe("Expédition le dimanche 3 janvier");
    expect(await say("ar")).toMatch(/3/);
    expect(leavesOnText(null, (() => "") as never, "en")).toBeNull();
  });
});
