import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import { formatMessage, hasOwnText, type MessageKey, type MessageValue } from "@/lib/i18n/messages";
import { GiftUnlockedLine } from "./PromotionProgressRail";

type Dict = Record<string, MessageValue | undefined>;
const translator = (locale: string, messages: Dict) => ({
  t: (key: MessageKey, values?: Record<string, string | number>) => formatMessage(locale, messages, key, values),
  hasOwn: (key: MessageKey) => hasOwnText(locale, messages, key),
});

afterEach(cleanup);

describe("free gift unlocked line in the page's language only (B15-2)", () => {
  it("a language without the named sentence: its plain sentence, whole, and the gift's name on its own line", () => {
    // A third language with the plain "a gift is waiting" sentence but not the named one.
    const fr = { ...en, "promotions.gift.waiting": "Un cadeau vous attend" } as Dict;
    const { t, hasOwn } = translator("fr", fr);
    render(<GiftUnlockedLine t={t} hasOwn={hasOwn} names={["Mini Oud Royal"]} />);
    expect(screen.getByText(/Un cadeau vous attend/)).toBeInTheDocument();
    expect(screen.getByText("Mini Oud Royal")).toHaveAttribute("data-gift-name");
    expect(screen.queryByText(/Free gift unlocked/)).not.toBeInTheDocument();
  });

  it("English keeps the named sentence", () => {
    const { t, hasOwn } = translator("en", en as Dict);
    render(<GiftUnlockedLine t={t} hasOwn={hasOwn} names={["Mini Oud Royal"]} />);
    expect(screen.getByText("Free gift unlocked: Mini Oud Royal")).toBeInTheDocument();
  });
});
