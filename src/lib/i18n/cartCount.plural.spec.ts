import { describe, expect, it } from "vitest";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";
import fr from "../../messages/fr.json";
import { formatMessage, withoutBidiIsolates, type MessageValue } from "./messages";

type Dict = Record<string, MessageValue | undefined>;
const label = (locale: string, messages: Dict, count: number) =>
  withoutBidiIsolates(formatMessage(locale, messages, "nav.cartCount", { count }));

describe("bag button count reads right in every language (B13-5)", () => {
  it("English: one item, two items", () => {
    expect(label("en", en as Dict, 1)).toBe("Cart, 1 item");
    expect(label("en", en as Dict, 2)).toBe("Cart, 2 items");
  });

  it("Arabic uses its number forms, never \"1 منتجات\"", () => {
    expect(label("ar", ar as Dict, 1)).toBe("السلة، منتج واحد");
    expect(label("ar", ar as Dict, 2)).toBe("السلة، منتجان");
    expect(label("ar", ar as Dict, 5)).toBe("السلة، 5 منتجات");
    expect(label("ar", ar as Dict, 11)).toBe("السلة، 11 منتجًا");
    expect(label("ar", ar as Dict, 100)).toBe("السلة، 100 منتج");
  });

  it("every language keeps the count in its sentence", () => {
    for (const [locale, messages] of [["en", en], ["ar", ar], ["fr", fr]] as const) {
      for (const count of [3, 12]) {
        expect(label(locale, messages as Dict, count)).toContain(String(count));
      }
    }
  });

  it("Arabic says one offer as one, not \"1 طرق للتوفير\" (734)", () => {
    const ways = (count: number) => withoutBidiIsolates(formatMessage("ar", ar as Dict, "promo.waysToSave", { count }));
    expect([1, 2, 3, 11, 100].map(ways)).toEqual([
      "طريقة واحدة للتوفير",
      "طريقتان للتوفير",
      "3 طرق للتوفير",
      "11 طريقة للتوفير",
      "100 طريقة للتوفير",
    ]);
  });
});
