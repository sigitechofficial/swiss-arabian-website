import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import { createTranslator, hasOwnText, loadClientMessages, loadMessages } from "./messages";
import pendingList from "./translations-pending.json";

describe("wording sent to the browser (UAE-G841)", () => {
  it("sends nothing for English: the browser has English in its bundle", async () => {
    expect(Object.keys(await loadClientMessages("en"))).toHaveLength(0);
  });

  it("sends only a language's own translations, and the browser reads the same wording", async () => {
    const own = await loadClientMessages("ar");
    const all = await loadMessages("ar");
    expect(Object.keys(own).length).toBeGreaterThan(0);
    expect(Object.keys(own).length).toBeLessThan(Object.keys(all).length);
    for (const key of Object.keys(own)) expect(own[key]).not.toEqual((en as Record<string, unknown>)[key]);
    const server = createTranslator("ar", all);
    const browser = createTranslator("ar", own);
    for (const key of Object.keys(en).slice(0, 400)) {
      expect(browser(key as keyof typeof en, { count: 2, name: "x", label: "y" })).toBe(
        server(key as keyof typeof en, { count: 2, name: "x", label: "y" }),
      );
    }
  });
});

describe("hasOwnText with the browser's messages (user, 2026-12-15)", () => {
  it("English has its own sentences although the browser is sent none", async () => {
    const sent = await loadClientMessages("en");
    expect(hasOwnText("en", sent, "promotions.qualify.freeMethodUnlocked")).toBe(true);
    expect(hasOwnText("en", sent, "no.such.key")).toBe(false);
  });

  it("another language has its own text only where it was translated", async () => {
    const sent = await loadClientMessages("ar");
    expect(hasOwnText("ar", sent, "promotions.qualify.freeShippingUnlocked")).toBe(true);
    // A text still waiting for its translation (the owner's list) has no text of its own.
    // The list may be empty once every text is translated (French site, 2026-12-20): then there is
    // nothing waiting to check.
    const waiting = pendingList.fr.site;
    const french = await loadClientMessages("fr");
    for (const key of waiting) expect(hasOwnText("fr", french, key), key).toBe(false);
  });
});
