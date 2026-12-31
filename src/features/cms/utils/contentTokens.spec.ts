import { describe, expect, it } from "vitest";
import { getTranslator } from "@/lib/i18n/messages";
import { deliveryDaysText } from "@/lib/format/deliveryDays";
import type { StorefrontMarketDelivery } from "@/features/markets/types/market";
import { fillContentData, fillContentHtml, fillContentMessage, fillContentText, namesToken, splitSentences } from "./contentTokens";
import { contentTokenValues } from "./contentTokenValues";

/** B13-4: delivery days come only from the delivery method; `{deliveryDays}` never reaches a shopper. */
function delivery(min: number | null, max: number | null, threshold: string | null = "250"): StorefrontMarketDelivery {
  return {
    currencyCode: "AED",
    freeDeliveryThreshold: threshold,
    standard: {
      methodCode: "standard_delivery",
      methodType: "STANDARD",
      displayName: "Standard Delivery",
      fee: "16",
      freeDeliveryThreshold: threshold,
      estimatedMinDays: min,
      estimatedMaxDays: max,
    },
    express: null,
  } as StorefrontMarketDelivery;
}

describe("deliveryDaysText", () => {
  it("writes a range, a single day, or nothing", async () => {
    const t = await getTranslator("en");
    expect(deliveryDaysText({ min: 2, max: 5 }, "en", t)).toBe("2–5");
    expect(deliveryDaysText({ min: 3, max: 3 }, "en", t)).toBe("3");
    expect(deliveryDaysText({ min: 4, max: null }, "en", t)).toBe("4");
    expect(deliveryDaysText({ min: null, max: null }, "en", t)).toBeNull();
    // A range saved the wrong way round still reads low–high.
    expect(deliveryDaysText({ min: 5, max: 2 }, "en", t)).toBe("2–5");
  });

  it("Arabic and French pages: Latin digits like prices; the range from the language's message", async () => {
    // The range pattern is still English in Arabic (translations pending), so it is isolated (FSI…PDI).
    expect(deliveryDaysText({ min: 2, max: 5 }, "ar", await getTranslator("ar"))?.replace(/[\u2066-\u2069]/g, "")).toBe("2–5");
    expect(deliveryDaysText({ min: 2, max: 5 }, "fr", await getTranslator("fr"))).toMatch(/^2.*5$/);
    expect(deliveryDaysText({ min: 2, max: 5 }, "ar", await getTranslator("ar"))).not.toMatch(/[٠-٩]/);
  });
});

describe("content tokens", () => {
  const filled = async (min: number | null, max: number | null, locale = "en") =>
    contentTokenValues(delivery(min, max), locale, await getTranslator(locale as "en"));

  it("fills {deliveryDays} in a top-bar message from the standard method", async () => {
    expect(fillContentMessage("Delivered in {deliveryDays} working days", await filled(2, 5))).toBe(
      "Delivered in 2–5 working days",
    );
    expect(fillContentMessage("يصلك خلال {deliveryDays} أيام عمل", await filled(3, 3, "ar"))).toBe("يصلك خلال 3 أيام عمل");
  });

  it("a market with no range: the top-bar message is not shown", async () => {
    expect(fillContentMessage("Delivered in {deliveryDays} working days", await filled(null, null))).toBeNull();
    expect(fillContentMessage("Delivered in {deliveryDays} working days", contentTokenValues(null, "en", await getTranslator("en")))).toBeNull();
  });

  it("long text: only the sentence naming a missing value is left out", async () => {
    const text = "We pack with care. Orders arrive in {deliveryDays} working days. Returns within 14 days.";
    expect(fillContentText(text, await filled(2, 5))).toBe("We pack with care. Orders arrive in 2–5 working days. Returns within 14 days.");
    expect(fillContentText(text, await filled(null, null))).toBe("We pack with care. Returns within 14 days.");
    expect(fillContentText("سنوصل خلال {deliveryDays} أيام عمل؟ شكراً.", await filled(null, null, "ar"))).toBe("شكراً.");
  });

  it("rich text: tags kept, an emptied paragraph removed", async () => {
    const html = '<h2>Shipping</h2><p>Orders arrive in <strong>{deliveryDays}</strong> working days.</p><p>Free over {freeDeliveryThreshold}.</p>';
    expect(fillContentHtml(html, await filled(2, 5))).toBe(
      '<h2>Shipping</h2><p>Orders arrive in <strong>2–5</strong> working days.</p><p>Free over ⁦⃃250⁩.</p>'.replace("⁦⃃250⁩", (await filled(2, 5)).freeDeliveryThreshold as string),
    );
    const missing = fillContentHtml('<h2>Shipping</h2><p>Orders arrive in {deliveryDays} working days.</p>', await filled(null, null));
    expect(missing).toBe("<h2>Shipping</h2>");
  });

  it("never lets a literal {deliveryDays} reach a shopper (any text shape)", async () => {
    const none = await filled(null, null);
    const shapes = [
      fillContentMessage("Only {deliveryDays}", none) ?? "",
      fillContentText("A. {deliveryDays} days. B.", none),
      fillContentHtml("<p>x {deliveryDays}</p><ul><li>{deliveryDays} days</li></ul>", none),
      JSON.stringify(fillContentData({ title: "{deliveryDays}", items: [{ body: "<p>In {deliveryDays}.</p>" }] }, none)),
    ];
    for (const shape of shapes) expect(shape).not.toContain("{deliveryDays}");
  });

  it("text in braces that is not a token stays as written", async () => {
    expect(fillContentText("Use code {SAVE10} today.", await filled(2, 5))).toBe("Use code {SAVE10} today.");
  });

  it("a sentence that crosses markup is never cut: its smallest block is left out", async () => {
    const html = "<p>We pack with care. It arrives in <strong>{deliveryDays}</strong> working days.</p><p>Thank you.</p>";
    expect(fillContentHtml(html, await filled(null, null))).toBe("<p>Thank you.</p>");
    expect(fillContentHtml("<ul><li>Fast: <a href=\"/x\">{deliveryDays} days</a>.</li><li>Gift wrap.</li></ul>", await filled(null, null))).toBe(
      "<ul><li>Gift wrap.</li></ul>",
    );
    // Present: markup kept, value filled.
    expect(fillContentHtml(html, await filled(2, 5))).toBe(
      "<p>We pack with care. It arrives in <strong>2–5</strong> working days.</p><p>Thank you.</p>",
    );
  });
});

describe("sentences, per language", () => {
  it("Arabic: ؟ ends a sentence, the comma ، does not", () => {
    expect(splitSentences("كم يستغرق التوصيل؟ نوصل خلال {deliveryDays} أيام، في كل المدن. شكراً.")).toEqual([
      "كم يستغرق التوصيل؟ ",
      "نوصل خلال {deliveryDays} أيام، في كل المدن. ",
      "شكراً.",
    ]);
  });

  it("decimals and abbreviations do not end a sentence (English, French)", () => {
    expect(splitSentences("Orders over 2.5 kg ship e.g. by courier. Done.")).toEqual([
      "Orders over 2.5 kg ship e.g. by courier. ",
      "Done.",
    ]);
    expect(splitSentences("Livraison env. {deliveryDays} jours ouvrés. Merci.")).toEqual([
      "Livraison env. {deliveryDays} jours ouvrés. ",
      "Merci.",
    ]);
  });

  it("French page: only the sentence naming a missing value goes", async () => {
    const values = contentTokenValues(delivery(null, null), "fr", await getTranslator("fr"));
    expect(fillContentText("Livraison sous {deliveryDays} jours ouvrés. Retours gratuits.", values)).toBe("Retours gratuits.");
  });
});

/** UAE-G1233: the return window is the market's after-sales policy, the number the product page says. */
describe("return window tokens", () => {
  const values = async (returnWindowDays: number | null, exchangeWindowDays: number | null = null, locale = "en") =>
    contentTokenValues(delivery(2, 5), locale, await getTranslator(locale as "en"), { returnWindowDays, exchangeWindowDays });

  it("fills {returnWindowDays} in the bar from the policy", async () => {
    expect(fillContentMessage("Easy {returnWindowDays}-day returns, no questions asked", await values(14))).toBe(
      "Easy 14-day returns, no questions asked",
    );
    expect(fillContentMessage("Easy {returnWindowDays}-day returns", await values(30))).toBe("Easy 30-day returns");
    expect(fillContentMessage("إرجاع سهل خلال {returnWindowDays} يومًا", await values(14, null, "ar"))).toBe(
      "إرجاع سهل خلال 14 يومًا",
    );
  });

  it("a market without returns: the bar message is not shown, a page sentence is left out", async () => {
    expect(fillContentMessage("Easy {returnWindowDays}-day returns", await values(null))).toBeNull();
    expect(
      fillContentText("Delivered in {deliveryDays} working days. Returns within {returnWindowDays} days.", await values(null)),
    ).toBe("Delivered in 2–5 working days.");
    expect(
      fillContentHtml("<p>Unopened items can be returned within {returnWindowDays} days.</p><p>Thank you.</p>", await values(null)),
    ).toBe("<p>Thank you.</p>");
  });

  it("an older backend without return windows states none", async () => {
    const old = contentTokenValues(delivery(2, 5), "en", await getTranslator("en"));
    expect(fillContentMessage("Easy {returnWindowDays}-day returns", old)).toBeNull();
  });

  it("{refundDays} and {cancelWindow} from the same policy; left out when the market has none (ST-56)", async () => {
    const policy = async (locale: "en" | "ar" | "fr", cancelWindowMinutes: number | null) =>
      contentTokenValues(delivery(2, 5), locale, await getTranslator(locale), {
        returnWindowDays: 14,
        exchangeWindowDays: 7,
        refundDays: { min: 5, max: 12 },
        cancelWindowMinutes,
      });
    const text = "Your bank shows it in {refundDays} working days. You can cancel within {cancelWindow}.";
    expect(fillContentText(text, await policy("en", 30))).toBe(
      "Your bank shows it in 5–12 working days. You can cancel within 30 minutes.",
    );
    expect(fillContentText(text, await policy("en", 1440))).toContain("within 24 hours.");
    expect(fillContentText(text, await policy("en", null))).toBe("Your bank shows it in 5–12 working days.");
    expect((await policy("ar", 30)).cancelWindow).toContain("دقيقة");
    expect((await policy("fr", 60)).cancelWindow).toContain("heure");
  });

  it("{deliveryDays} counts the days on which no order leaves, like the product page (ST-56)", async () => {
    const market = { ...delivery(2, 5), closedDays: { weekdays: [7], dates: [], timeZone: "Asia/Dubai" } };
    const days = async (now: string) =>
      contentTokenValues(market as never, "en", await getTranslator("en"), null, new Date(now)).deliveryDays;
    expect(await days("2026-12-05T06:00:00Z")).toBe("2–5"); // Saturday
    expect(await days("2026-12-06T06:00:00Z")).toBe("3–6"); // Sunday, closed
  });

  it("{exchangeWindowDays} from its own window; article bodies are filled too", async () => {
    const v = await values(14, 7);
    expect(
      fillContentData([{ type: "p", text: "Exchanges within {exchangeWindowDays} days." }], v),
    ).toEqual([{ type: "p", text: "Exchanges within 7 days." }]);
  });

  it("{offer:AED 100}, a special offer's own amount, reads as staff wrote it", () => {
    const bar = "Free delivery over {offer:AED 100}";
    expect(namesToken([bar])).toBe(true);
    expect(fillContentMessage(bar, {})).toBe("Free delivery over AED 100");
    expect(fillContentText("Free over {offer:د.إ. 100} now. Free over {freeDeliveryThreshold}.", {})).toBe("Free over د.إ. 100 now.");
    expect(fillContentData({ html: "<p>Free over <b>{offer:AED 100}</b></p>" }, {})).toEqual({ html: "<p>Free over <b>AED 100</b></p>" });
  });
});
