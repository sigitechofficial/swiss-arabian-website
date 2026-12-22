import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import ar from "@/messages/ar.json";
import { createTranslator, withoutBidiIsolates, type MessageValue } from "@/lib/i18n/messages";
import type { PdpOffer } from "../types/offerVoucher";
import { voucherSubline } from "./offerVoucher";

const offers = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ campaignCode: `C${index}`, short: index === 1 ? "10% off" : undefined }) as unknown as PdpOffer);

const read = (text: string) => withoutBidiIsolates(text).replace(/\u0000\w+\u0000/g, "_");

describe("other offers count reads as a plural in every language (tester 2026-12-13: \"و1 عروض أخرى\")", () => {
  const english = createTranslator("en", en as unknown as Record<string, MessageValue>);

  it("one more offer is singular, two are plural", () => {
    expect(read(voucherSubline(offers(3), english)!.text)).toBe("Other offers: _ and 1 more.");
    expect(read(voucherSubline(offers(4), english)!.text)).toBe("Other offers: _ and 2 more.");
    expect(voucherSubline([offers(1)[0], { campaignCode: "X" } as unknown as PdpOffer], english)!.text).toBe("1 more offer.");
    expect(voucherSubline([offers(1)[0], ...offers(3).slice(0, 2).map((o) => ({ ...o, short: undefined }))], english)!.text).toBe("2 more offers.");
  });

  it("each language picks its own plural form from the count, falling back to its 'other' form", () => {
    const messages = {
      "promo.plusMore": { one: "عرض آخر.", two: "عرضان آخران.", few: "{count} عروض أخرى.", many: "{count} عرضًا آخر.", other: "{count} عرض آخر." },
    } as Record<string, MessageValue>;
    const arabic = createTranslator("ar", messages);
    const only = (count: number) => [offers(1)[0], ...Array.from({ length: count }, (_, i) => ({ campaignCode: `M${i}` }) as unknown as PdpOffer)];
    expect(read(voucherSubline(only(1), arabic)!.text)).toBe("عرض آخر.");
    expect(read(voucherSubline(only(2), arabic)!.text)).toBe("عرضان آخران.");
    expect(read(voucherSubline(only(3), arabic)!.text)).toBe("3 عروض أخرى.");
    expect(read(voucherSubline(only(11), arabic)!.text)).toBe("11 عرضًا آخر.");
    const french = createTranslator("fr", { "promo.plusMore": { other: "Et {count} autres." } } as Record<string, MessageValue>);
    expect(read(voucherSubline(only(2), french)!.text)).toBe("Et 2 autres.");
  });

  it("the shop's Arabic says one, two and many offers in their own forms (tester 2026-12-13: \"و1 عروض أخرى\")", () => {
    const arabic = createTranslator("ar", ar as unknown as Record<string, MessageValue>);
    const only = (count: number) => [offers(1)[0], ...Array.from({ length: count }, (_, i) => ({ campaignCode: `M${i}` }) as unknown as PdpOffer)];
    expect(read(voucherSubline(only(1), arabic)!.text)).toBe("عرض آخر.");
    expect(read(voucherSubline(only(2), arabic)!.text)).toBe("عرضان آخران.");
    expect(read(voucherSubline(only(11), arabic)!.text)).toBe("11 عرضًا آخر.");
    expect(read(voucherSubline(offers(3), arabic)!.text)).toBe("بالإضافة إلى _ وعرض آخر.");
    expect(read(arabic("promo.offerCount", { count: 1 }))).toBe("عرض واحد");
  });
});

// UAE-G1234: the Sapil product page read "Another offer: ." with the name missing.
describe("an offer name with nothing to read is not a name", () => {
  const english = createTranslator("en", en as unknown as Record<string, MessageValue>);
  it("counts it in 'more' instead of leaving an empty slot", () => {
    const two = [
      { campaignCode: "A", short: "10% off" },
      { campaignCode: "B", short: "\u2068\u2069 \u200f" },
    ] as unknown as PdpOffer[];
    expect(voucherSubline(two, english)!.text).toBe("1 more offer.");
    const named = [{ campaignCode: "A" }, { campaignCode: "B", short: "\u2068Free gift\u2069" }] as unknown as PdpOffer[];
    expect(read(voucherSubline(named, english)!.text)).toBe("Another offer: _.");
  });
});

