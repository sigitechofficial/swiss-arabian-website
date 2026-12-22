import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import type { Translator } from "@/lib/i18n/messages";
import { checkoutCtaLabel } from "./checkoutCtaLabel";

const messages = en as unknown as Record<string, string>;
const t: Translator = (key, values) =>
  Object.entries(values ?? {}).reduce((text, [name, value]) => text.replace(`{${name}}`, String(value)), messages[key] ?? String(key));

describe("checkout Pay button words", () => {
  it("says the total is being updated while a bag change is worked out, not the old amount", () => {
    const label = checkoutCtaLabel({ kind: "place", updating: true, amount: 539.1, currency: "AED", t });
    expect(label).toBe(messages["checkout.summary.updatingTotal"]);
    expect(label).not.toContain("539");
  });

  it("shows what will be paid once the total is known", () => {
    const label = checkoutCtaLabel({ kind: "place", updating: false, amount: 495, currency: "AED", t });
    expect(label).toContain("495.00");
  });

  it("reads Place order until the checkout quote arrives", () => {
    expect(checkoutCtaLabel({ kind: "place", updating: false, amount: null, currency: "AED", t })).toBe(messages["checkout.cta.place"]);
  });

  it("keeps the place-order label while the order is being placed", () => {
    const label = checkoutCtaLabel({ kind: "submitting", updating: true, amount: 495, currency: "AED", t });
    expect(label).toContain("495.00");
  });

  it("the continue step says it too, then keeps its own words", () => {
    expect(checkoutCtaLabel({ kind: "continue", updating: true, amount: 495, currency: "AED", t })).toBe(messages["checkout.summary.updatingTotal"]);
    expect(checkoutCtaLabel({ kind: "continue", updating: false, amount: 495, currency: "AED", t })).toBe(messages["checkout.cta.continue"]);
  });
});
