import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import sapilAccount from "@/brands/sapil/i18n/messages/en/account.json";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/track",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

import { TrackLookupView } from "./TrackLookupView";
import { surfaceCard } from "@/styles/shopChrome";
import { trackEyebrow } from "@/styles/trackChrome";

describe("order tracking asks for what a shopper has (UAE-G716)", () => {
  it("the lookup form asks for the order number and the email or phone used at checkout", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <TrackLookupView />
      </QueryClientProvider>,
    );
    const contact = screen.getByRole("textbox", { name: /email or phone used at checkout/i });
    expect(contact).toHaveAttribute("autocomplete", "email");
    expect(document.body.textContent ?? "").not.toMatch(/token/i);
  });

  it("reads clearly: copper eyebrow (not faded beige), the form in the shop's content card", () => {
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <TrackLookupView />
      </QueryClientProvider>,
    );
    expect(screen.getByText(en["track.eyebrow"])).toHaveClass(...trackEyebrow.split(" "));
    expect(trackEyebrow).not.toMatch(/beige/);
    expect(container.querySelector("form")).toHaveClass(...surfaceCard.split(" "));
    // The example fits a phone-width field; the label above says the rest.
    expect(screen.getByRole("textbox", { name: /email or phone used at checkout/i })).toHaveAttribute(
      "placeholder",
      en["track.contactPlaceholder"],
    );
  });

  it("no tracking, return or chat text asks a shopper for a token or an email code", () => {
    const shopperText = Object.entries({ ...en, ...prefixed(sapilAccount, "account.") }).filter(
      ([key]) => /^(track\.|account\.track|afterSales\.|assistant\.guestReturn\.)/.test(key),
    );
    const asking = shopperText.filter(([, value]) =>
      /\btoken\b|code from your (order )?(confirmation )?email/i.test(String(value)),
    );
    expect(asking).toEqual([]);
  });
});

function prefixed(table: Record<string, unknown>, prefix: string): Record<string, unknown> {
  return Object.fromEntries(Object.entries(table).map(([key, value]) => [`${prefix}${key}`, value]));
}
