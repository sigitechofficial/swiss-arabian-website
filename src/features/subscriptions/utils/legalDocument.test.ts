import { describe, expect, it } from "vitest";
import { readLegalDocument, withoutRepeatedTitle } from "./legalDocument";

const AGREEMENT = [
  "Subscription agreement: Shaghaf Discovery",
  "1. What you are signing up for. Shaghaf Discovery is a monthly perfume subscription.",
  "2. Price and payment. The price is AED 89.00 a month.",
  "3. Card authorisation. By saving your card, you authorise us:\n- for your first month; and\n- every month after that.",
  "If a payment fails, we may try again.",
].join("\n\n");

describe("readLegalDocument", () => {
  it("reads the title, numbered sections, headings, paragraphs and lists", () => {
    const doc = readLegalDocument(AGREEMENT);
    expect(doc.intro).toBe("Subscription agreement: Shaghaf Discovery");
    expect(doc.sections.map((s) => [s.number, s.heading])).toEqual([
      ["1", "What you are signing up for"],
      ["2", "Price and payment"],
      ["3", "Card authorisation"],
    ]);
    expect(doc.sections[2].blocks).toEqual([
      { kind: "text", text: "By saving your card, you authorise us:" },
      { kind: "list", items: ["for your first month; and", "every month after that."] },
      { kind: "text", text: "If a payment fails, we may try again." },
    ]);
  });

  it("reads Arabic-Indic numbers and the Arabic full stop", () => {
    const doc = readLegalDocument("١. السعر۔ السعر شهري.\n\n٢. الإلغاء۔ يمكنك الإلغاء.");
    expect(doc.sections.map((s) => [s.number, s.heading])).toEqual([
      ["١", "السعر"],
      ["٢", "الإلغاء"],
    ]);
  });

  it("leaves text without numbered sections as written", () => {
    const text = "One paragraph only.\n\nAnother one.";
    expect(readLegalDocument(text)).toEqual({ intro: text, sections: [] });
  });

  it("a section whose first sentence is too long keeps all of it as text, with no heading", () => {
    const long = `1. ${"word ".repeat(40)}end. More.\n\n2. Short. Body.`;
    const doc = readLegalDocument(long);
    expect(doc.sections[0].heading).toBe("");
    expect(doc.sections[0].blocks[0]).toMatchObject({ kind: "text" });
    expect(doc.sections[1].heading).toBe("Short");
  });
});

describe("withoutRepeatedTitle", () => {
  it("drops the heading the modal already shows", () => {
    expect(withoutRepeatedTitle("Subscription agreement: Shaghaf Discovery", "Subscription agreement")).toBe("Shaghaf Discovery");
  });
  it("keeps a first line that does not repeat it", () => {
    expect(withoutRepeatedTitle("Fragrance Box terms", "Subscription agreement")).toBe("Fragrance Box terms");
    expect(withoutRepeatedTitle("Subscription agreements apply", "Subscription agreement")).toBe("Subscription agreements apply");
  });
});
