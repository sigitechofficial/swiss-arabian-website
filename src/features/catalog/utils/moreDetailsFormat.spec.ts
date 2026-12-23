import { describe, expect, it } from "vitest";
import {
  detailText,
  formatDetailDate,
  formatDetailList,
  formatDetailNumber,
  type MoreDetailsFormat,
} from "./moreDetailsFormat";

/** Intl's spaces (narrow / no-break) as plain spaces, so the expectations stay readable. */
const plain = (text: string | null) => text?.replace(/[\u202f\u00a0]/g, " ") ?? null;

const words = {
  yes: "YES",
  no: "NO",
  newTab: "(new tab)",
  withUnit: (unit: string, value: string) => (unit === "g" ? `${value} GRAMS` : null),
};
const format = (locale: string, timeZone = "Asia/Dubai"): MoreDetailsFormat => ({ locale, timeZone, words });

describe("More details values in the page's language (EN, AR, FR)", () => {
  it("numbers: the language's separators, Latin digits", () => {
    expect(plain(formatDetailNumber(1234.5, "en"))).toBe("1,234.5");
    expect(plain(formatDetailNumber(1234.5, "fr"))).toBe("1 234,5");
    const arabic = formatDetailNumber(1234.5, "ar");
    expect(arabic).toMatch(/^[0-9.,٬٫\s\u200f\u061c]+$/);
    expect(arabic).not.toMatch(/[٠-٩]/);
  });

  it("a calendar day is that day in every time zone", () => {
    expect(formatDetailDate("2026-12-19", false, "en", "Pacific/Honolulu")).toBe("19 December 2026");
    expect(formatDetailDate("2026-12-19", false, "fr", "Asia/Tokyo")).toBe("19 décembre 2026");
    const arabic = formatDetailDate("2026-12-19", false, "ar", "Asia/Dubai");
    expect(arabic).toContain("19");
    expect(arabic).toContain("2026");
    expect(arabic).toContain("ديسمبر");
  });

  it("a date and time reads in the market's time zone", () => {
    expect(plain(formatDetailDate("2026-12-19T20:30:00Z", true, "en", "Asia/Dubai"))).toMatch(/^20 December 2026.*00:30$/);
    expect(plain(formatDetailDate("2026-12-19T20:30:00Z", true, "fr", "UTC"))).toMatch(/^19 décembre 2026.*20:30$/);
  });

  it("lists: joined the language's way", () => {
    expect(formatDetailList(["Spring", "Summer"], "en")).toBe("Spring, Summer");
    // Each language's own list (Intl's data): French and Arabic join the last two with "et" / "و".
    expect(formatDetailList(["Printemps", "Été", "Hiver"], "fr")).toBe("Printemps, Été et Hiver");
    expect(formatDetailList(["ربيع", "صيف", "شتاء"], "ar")).toBe("ربيع، وصيف، وشتاء");
  });

  it("yes/no and units come from the brand's words; a unit without wording shows its code", () => {
    expect(detailText({ kind: "boolean", value: true }, format("en"))).toBe("YES");
    expect(detailText({ kind: "boolean", value: false }, format("fr"))).toBe("NO");
    expect(detailText({ kind: "number", value: 50, unit: "g" }, format("en"))).toBe("50 GRAMS");
    expect(detailText({ kind: "number", value: 2.5, unit: "stone" }, format("fr"))).toBe("2,5 stone");
    expect(detailText({ kind: "url", url: "https://x" }, format("en"))).toBeNull();
  });
});
