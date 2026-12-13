import { describe, expect, it } from "vitest";
import ar from "../../messages/ar.json";
import fr from "../../messages/fr.json";
import sapilBagAr from "../../brands/sapil/i18n/messages/ar/bag.json";
import sapilProductAr from "../../brands/sapil/i18n/messages/ar/product.json";
import { hasOwnText, type MessageValue } from "./messages";

type Dict = Record<string, MessageValue | undefined>;

// B16-1: phones show the short add-to-bag label; it read "Add" in English on Arabic and French pages.
describe("the short add-to-bag label is each language's own text", () => {
  it.each([
    ["ar", ar],
    ["fr", fr],
  ] as const)("%s has its own short label, the owner's word for the same button", (locale, messages) => {
    expect(hasOwnText(locale, messages as Dict, "addToBagShort")).toBe(true);
    // Taken from the owner's add-to-bag button on the assistant's product cards: the two never differ.
    expect((messages as Dict).addToBagShort).toBe((messages as Dict)["assistant.add"]);
  });
});

// Sapil's product cards: the same button, Sapil's own wording (B16-1).
describe("Sapil's card add button is the language's own text", () => {
  it("ar has its own \"Add\", the owner's word for the bag's add button", () => {
    // Typed by the JSON imports: both keys are plain strings (bag.items is a plural object, untouched).
    expect(sapilProductAr.add).toBeTruthy();
    expect(sapilProductAr.add).not.toBe("Add");
    expect(sapilProductAr.add).toBe(sapilBagAr.add);
  });
});
