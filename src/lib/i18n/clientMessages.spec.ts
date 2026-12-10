import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import { createTranslator, loadClientMessages, loadMessages } from "./messages";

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
