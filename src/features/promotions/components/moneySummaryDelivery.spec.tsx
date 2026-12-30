import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import ar from "@/messages/ar.json";
import en from "@/messages/en.json";
import fr from "@/messages/fr.json";
import { ShopLocaleProvider } from "@/lib/i18n/ShopLocaleProvider";
import { MoneySummary } from "./MoneySummary";

afterEach(cleanup);

/** With no delivery option the checkout said "Free" (ST-45). */
describe("MoneySummary delivery", () => {
  it.each([
    ["en", en, "Not available", "Free"],
    ["ar", ar, "غير متاح", ar["orders.free"]],
    ["fr", fr, "Non disponible", fr["orders.free"]],
  ] as const)("says delivery is not available, never free (%s)", (locale, messages, text, free) => {
    const summary = (unavailable: boolean) => (
      <ShopLocaleProvider locale={locale} messages={messages}>
        <MoneySummary
          className="checkout"
          currency="AED"
          subtotal={40}
          discount={0}
          shipping={unavailable ? null : 0}
          shippingUnavailable={unavailable}
          shippingDiscount={0}
          total={40}
        />
      </ShopLocaleProvider>
    );
    const { rerender } = render(summary(true));
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByText(free)).toBeNull();
    rerender(summary(false));
    expect(screen.getByText(free)).toBeInTheDocument();
    expect(screen.queryByText(text)).toBeNull();
  });
});
