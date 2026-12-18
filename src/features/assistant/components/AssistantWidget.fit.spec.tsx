import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AssistantWidget } from "./AssistantWidget";
import type { AssistantCard, AssistantChatResponse, AssistantHistory } from "../types";

// Prices by the real display rule, without a discovery request (D56: each price asks for itself).
vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => import("@/test/displayPriceMock"));

vi.mock("@/features/promotions/hooks/useApplicablePromotions", () => ({
  useApplicablePromotions: () => ({ data: undefined }),
}));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("@/features/catalog/api/catalog.service", () => ({ fetchProductBySlug: vi.fn() }));
vi.mock("@/lib/api/apiClient", () => ({ apiPost: vi.fn() }));

// An old saved chat (or an older server) may still send a "why it fits" line on a card.
const card = (id: string, fit?: string): AssistantCard => ({
  productId: id,
  slug: id,
  name: `Product ${id}`,
  image: null,
  shortDescription: null,
  priceSummary: { price: 250, currencyCode: "AED", hasValidPrice: true },
  ...(fit ? ({ fit } as Partial<AssistantCard>) : {}),
});

async function show(cards: AssistantCard[]) {
  const history: AssistantHistory = { signedIn: false, conversationId: null, messages: [] };
  const answer: AssistantChatResponse = {
    conversationId: null,
    lang: "en",
    reply: { intent: "PRODUCT_SEARCH", text: "Here you are.", cards, quickReplies: [], handoff: false },
  };
  render(
    <AssistantWidget
      zoneCode="UAE"
      locale="en"
      send={vi.fn(async () => answer) as never}
      loadHistory={async () => history}
      clearHistory={async () => undefined}
      addToBag={vi.fn(async () => true)}
      handoff={vi.fn(async () => ({ ticketNumber: "T" }))}
    />,
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /chat with our shopping assistant/i }));
  await user.type(await screen.findByLabelText("Your message"), "oud{enter}");
  await screen.findByText("Here you are.");
  await waitFor(() => expect(document.querySelector("[data-assistant-cards]")).not.toBeNull());
}

/** No "why it fits" tag under a product ("Within your AED 400", "Amber, as you asked"): the cards show none. */
describe("no fit tag on product cards", () => {
  it("a card shows no fit line, even when one is sent", async () => {
    await show([card("p1", "Oud, as you asked · Within your AED 400.00"), card("p2")]);
    expect(document.querySelectorAll("[data-assistant-fit]")).toHaveLength(0);
    expect(screen.queryByText(/as you asked|Within your/)).toBeNull();
  });

  it("a ranked list shows none either", async () => {
    await show(Array.from({ length: 8 }, (_, i) => card(`p${i}`, i === 0 ? "Within your AED 99.00" : undefined)));
    expect(document.querySelector("[data-assistant-ranked]")).not.toBeNull();
    expect(screen.queryByText(/Within your/)).toBeNull();
  });
});
