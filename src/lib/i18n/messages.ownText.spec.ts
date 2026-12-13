import { describe, expect, it } from "vitest";
import { firstOwnText, hasOwnText, type MessageValue } from "./messages";

type Dict = Record<string, MessageValue | undefined>;
const english: Dict = { named: "Free {method} unlocked", plain: "Free delivery unlocked", count: { one: "1 item", other: "{count} items" } };

describe("own text of the served language (B13-6)", () => {
  it("English always has its own text; another language only where it differs from the English", () => {
    expect(hasOwnText("en", english, "named", english)).toBe(true);
    const fr: Dict = { ...english, plain: "Livraison gratuite débloquée" };
    expect(hasOwnText("fr", fr, "plain", english)).toBe(true);
    expect(hasOwnText("fr", fr, "named", english)).toBe(false);
    expect(hasOwnText("fr", {}, "plain", english)).toBe(false);
    expect(hasOwnText("fr", { count: { one: "1 article", other: "{count} articles" } }, "count", english)).toBe(true);
    expect(hasOwnText("fr", { count: { ...(english.count as object), other: "{count} items" } as MessageValue }, "count", english)).toBe(false);
  });

  it("uses the specific sentence where translated, else the plain one, whole", () => {
    const fr: Dict = { ...english, plain: "Livraison gratuite débloquée" };
    const has = (key: string) => hasOwnText("fr", fr, key, english);
    expect(firstOwnText(has, ["named", "plain"] as const)).toBe("plain");
    const fr2: Dict = { ...fr, named: "{method} gratuite débloquée" };
    expect(firstOwnText((key: string) => hasOwnText("fr", fr2, key, english), ["named", "plain"] as const)).toBe("named");
    // Neither translated: the plain one, so no translated value sits inside an English sentence.
    expect(firstOwnText(() => false, ["named", "plain"] as const)).toBe("plain");
  });
});
