import { describe, expect, it } from "vitest";

import { buildMonthsFromUpcoming } from "./subscriptionMonthlyTracker";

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
        { cycleNumber: 1, status: "PAID", periodStart: "2026-11-29T15:30:00.000Z", variantId: "v-abyad", sku: "ABRA040101", orderId: "o1", orderNumber: "URD1-1" },
        // A skip the backend also lists as upcoming: shown once, from the upcoming list.
        { cycleNumber: 3, status: "SKIPPED", periodStart: "2027-01-20T15:30:00.000Z" },
      ],
      upcoming: [
        { status: "PAUSED", cycleNumber: null, date: "2026-12-20T15:30:00.000Z", fragrance: null },
        { status: "PAUSED", cycleNumber: null, date: "2027-01-20T15:30:00.000Z", fragrance: null },
        { status: "UPCOMING", cycleNumber: 2, date: "2027-02-20T15:30:00.000Z", fragrance: { variantId: "v-amaani", productId: "p2", sku: "AMAA107301", name: null } },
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

  it("a month skipped ahead shows no fragrance: its fragrance goes in the next box", () => {
    const months = buildMonthsFromUpcoming({
      queue: [],
      surpriseSchedule: schedule,
      cycles: [{ cycleNumber: 3, status: "SKIPPED", periodStart: "2027-01-20T15:30:00.000Z" }],
      upcoming: [
        { status: "SKIPPED", cycleNumber: 3, date: "2027-01-20T15:30:00.000Z", fragrance: null },
        { status: "UPCOMING", cycleNumber: 4, date: "2027-02-20T15:30:00.000Z", fragrance: { variantId: "v-amber01", productId: "p3", sku: "AMB1108001", name: null } },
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
        { status: "UPCOMING", cycleNumber: 2, date: "2026-12-29T15:30:00.000Z", fragrance: { variantId: "v-amaani", productId: "p2", sku: "AMAA107301", name: null } },
      ],
      locale: "en",
      timeZone: "Asia/Dubai",
    });
    expect(months.map((m) => [m.label, m.gift])).toEqual([
      ["November", "Oud Tester 2 ml"],
      ["December", null],
    ]);
  });
});
