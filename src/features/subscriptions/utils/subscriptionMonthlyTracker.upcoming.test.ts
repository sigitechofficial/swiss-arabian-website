import { describe, expect, it } from "vitest";

import { buildMonthsFromUpcoming, withBoxLabels } from "./subscriptionMonthlyTracker";
import { englishTranslator } from "@/lib/i18n/messages";
import { aCycle } from "../testing/subscriptionAnswers";

const schedule = {
  months: [
    { position: 1, variantId: "v-abyad", productId: "p1", sku: "ABRA040101", name: "Abyad Al Arais", imageUrl: "https://img/abyad.png" },
    { position: 2, variantId: "v-amaani", productId: "p2", sku: "AMAA107301", name: "Amaani", imageUrl: "https://img/amaani.png" },
    { position: 3, variantId: "v-amber01", productId: "p3", sku: "AMB1108001", name: "Amber 01", imageUrl: "https://img/amber01.png" },
  ],
} as never;

describe("buildMonthsFromUpcoming (D15)", () => {
  it("shows recorded months, then the coming boxes exactly as the backend sends them, labelled by their own dates", () => {
    const months = buildMonthsFromUpcoming({
      queue: [],
      surpriseSchedule: schedule,
      cycles: [
        aCycle({ cycleNumber: 1, status: "PAID", periodStart: "2026-11-29T15:30:00.000Z", variantId: "v-abyad", sku: "ABRA040101", orderId: "o1", orderNumber: "URD1-1" }),
        // A skip the backend also lists as upcoming: shown once, from the upcoming list.
        aCycle({ cycleNumber: 3, status: "SKIPPED", periodStart: "2027-01-20T15:30:00.000Z" }),
      ],
      upcoming: [
        { status: "PAUSED", cycleNumber: null, date: "2026-12-20T15:30:00.000Z", fragrance: null },
        { status: "PAUSED", cycleNumber: null, date: "2027-01-20T15:30:00.000Z", fragrance: null },
        { status: "UPCOMING", cycleNumber: 2, date: "2027-02-20T15:30:00.000Z", fragrance: { variantId: "v-amaani", productId: "p2", sku: "AMAA107301", name: null, imageUrl: null } },
      ],
      locale: "en",
      timeZone: "Asia/Dubai",
    });
    expect(months.map((m) => [m.month, m.label, m.payment, m.fragrance, m.billingDate])).toEqual([
      [1, "November", "PAID", "Abyad Al Arais", null],
      [2, "December", "PAUSED", null, null],
      [3, "January", "PAUSED", null, null],
      [4, "February", "UPCOMING", "Amaani", "2027-02-20T15:30:00.000Z"],
    ]);
    expect(months[3].imageUrl).toBe("https://img/amaani.png");
  });

  it("names each month on the market's calendar, not UTC's (F69)", () => {
    // Paid at 1 am on 1 April in Dubai: 31 March in UTC.
    const months = buildMonthsFromUpcoming({
      queue: [],
      surpriseSchedule: schedule,
      cycles: [aCycle({ cycleNumber: 1, status: "PAID", periodStart: "2027-03-31T21:00:00.000Z", variantId: "v-abyad", sku: "ABRA040101", orderId: "o1", orderNumber: "URD1-1" })],
      upcoming: [{ status: "UPCOMING", cycleNumber: 2, date: "2027-04-30T21:00:00.000Z", fragrance: { variantId: "v-amaani", productId: "p2", sku: "AMAA107301", name: null, imageUrl: null } }],
      locale: "en",
      timeZone: "Asia/Dubai",
    });
    expect(months.map((m) => m.label)).toEqual(["April", "May"]);
  });

  it("a month skipped ahead shows no fragrance: its fragrance goes in the next box", () => {
    const months = buildMonthsFromUpcoming({
      queue: [],
      surpriseSchedule: schedule,
      cycles: [aCycle({ cycleNumber: 3, status: "SKIPPED", periodStart: "2027-01-20T15:30:00.000Z" })],
      upcoming: [
        { status: "SKIPPED", cycleNumber: 3, date: "2027-01-20T15:30:00.000Z", fragrance: null },
        { status: "UPCOMING", cycleNumber: 4, date: "2027-02-20T15:30:00.000Z", fragrance: { variantId: "v-amber01", productId: "p3", sku: "AMB1108001", name: null, imageUrl: null } },
      ],
      locale: "en",
      timeZone: "Asia/Dubai",
    });
    expect(months.map((m) => [m.label, m.payment, m.fragrance])).toEqual([
      ["January", "SKIPPED", null],
      ["February", "UPCOMING", "Amber 01"],
    ]);
  });
});

describe("box photos (pool picks and fallbacks are not in the plan year)", () => {
  it("uses the photo the backend sends for a coming box and a charged month", () => {
    const months = buildMonthsFromUpcoming({
      queue: [],
      surpriseSchedule: schedule,
      cycles: [
        // Month 1 shipped a fallback that isn't in the year.
        aCycle({ cycleNumber: 1, status: "PAID", periodStart: "2026-11-29T15:30:00.000Z", variantId: "v-pool-1", sku: "POOL000001", imageUrl: "https://img/pool-1.png", orderId: "o1", orderNumber: "URD1-1" }),
      ],
      upcoming: [
        { status: "UPCOMING", cycleNumber: 2, date: "2026-12-29T15:30:00.000Z", fragrance: { variantId: "v-pool-2", productId: "pp2", sku: "POOL000002", name: "Oud 07", imageUrl: "https://img/pool-2.png" } },
        // An older backend without photos: the year's photo when the box is in the year.
        { status: "UPCOMING", cycleNumber: 3, date: "2027-01-29T15:30:00.000Z", fragrance: { variantId: "v-amaani", productId: "p2", sku: "AMAA107301", name: null, imageUrl: null } },
      ],
      locale: "en",
      timeZone: "Asia/Dubai",
    });
    expect(months.map((m) => m.imageUrl)).toEqual([
      "https://img/pool-1.png",
      "https://img/pool-2.png",
      "https://img/amaani.png",
    ]);
  });
});

describe("free gift with each box", () => {
  it("shows the gift on a paid month only, never on a coming month", () => {
    const months = buildMonthsFromUpcoming({
      queue: [],
      surpriseSchedule: schedule,
      cycles: [
        {
          cycleNumber: 1,
          status: "PAID",
          periodStart: "2026-11-29T15:30:00.000Z",
          variantId: "v-abyad",
          sku: "ABRA040101",
          orderId: "o1",
          orderNumber: "URD1-1",
          gift: { sku: "TEST-OUD-2ML", name: "Oud Tester 2 ml" },
        },
      ],
      upcoming: [
        { status: "UPCOMING", cycleNumber: 2, date: "2026-12-29T15:30:00.000Z", fragrance: { variantId: "v-amaani", productId: "p2", sku: "AMAA107301", name: null, imageUrl: null } },
      ],
      locale: "en",
      timeZone: "Asia/Dubai",
    });
    expect(months.map((m) => [m.label, m.gift])).toEqual([
      ["November", "Oud Tester 2 ml"],
      ["December", null],
    ]);
  });

  it("in year 2 shows only that year's months: month 13 paid and the boxes to come (F74)", () => {
    const cycles = Array.from({ length: 13 }, (_, index) => ({
      cycleNumber: index + 1,
      status: "PAID",
      periodStart: new Date(Date.UTC(2026, 11 + index, 29, 20, 38)).toISOString(),
      name: `Box ${index + 1}`,
      orderId: `o${index + 1}`,
      orderNumber: `URD1-${index + 1}`,
    }));
    const months = buildMonthsFromUpcoming({
      queue: [],
      surpriseSchedule: schedule,
      cycles,
      upcoming: [
        { status: "UPCOMING", cycleNumber: 14, date: "2028-01-29T20:38:00.000Z", fragrance: { variantId: "v-amaani", productId: "p2", sku: "AMAA107301", name: "Amaani", imageUrl: null } },
      ],
      locale: "en",
      timeZone: "Asia/Dubai",
      planYear: { firstCycle: 13, lastCycle: 24 },
    });
    expect(months.map((m) => [m.month, m.label, m.payment, m.fragrance])).toEqual([
      [1, "December", "PAID", "Box 13"],
      [2, "January", "UPCOMING", "Amaani"],
    ]);
  });

  it("finding 8: boxes after an open-ended pause stay in the plan, with no date, named by their number", () => {
    const months = buildMonthsFromUpcoming({
      queue: [],
      surpriseSchedule: schedule,
      cycles: [aCycle({ cycleNumber: 1, status: "PAID", periodStart: "2026-11-29T15:30:00.000Z", variantId: "v-abyad", sku: "ABRA040101", orderId: "o1", orderNumber: "URD1-1" })],
      upcoming: [
        { status: "AFTER_RESUME", cycleNumber: 2, date: null, fragrance: { variantId: "v-amaani", productId: "p2", sku: "AMAA107301", name: null, imageUrl: null } },
        { status: "AFTER_RESUME", cycleNumber: 3, date: null, fragrance: null },
      ],
      locale: "en",
      timeZone: "Asia/Dubai",
    });
    const named = withBoxLabels(months, englishTranslator);
    expect(named.map((m) => [m.label, m.payment, m.afterResume, m.fragrance, m.billingDate])).toEqual([
      ["November", "PAID", undefined, "Abyad Al Arais", null],
      ["Box 2", "UPCOMING", true, "Amaani", null],
      ["Box 3", "UPCOMING", true, null, null],
    ]);
  });
});
