import { describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AssistantWidget } from "./AssistantWidget";

/** An answer by its whole text (product names in it are set in bold, a separate element). */
const answerText = (pattern: RegExp) => (_: string, el: Element | null) =>
  el?.hasAttribute("data-reply-text") === true && pattern.test(el.textContent ?? "");
import type { AssistantChatResponse, AssistantHistory } from "../types";

// Prices by the real display rule, without a discovery request (D56: each price asks for itself).
vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => import("@/test/displayPriceMock"));

/** The bag's offer progress, as the bag drawer reads it (the cart quote). */
const bagProgress = vi.hoisted(() => ({ current: null as unknown }));
vi.mock("@/features/promotions/hooks/useApplicablePromotions", () => ({
  useApplicablePromotions: () => ({ data: bagProgress.current ? { progress: bagProgress.current } : undefined }),
}));

vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const fetchProductBySlug = vi.hoisted(() => vi.fn());
const apiPost = vi.hoisted(() => vi.fn());
vi.mock("@/features/catalog/api/catalog.service", () => ({ fetchProductBySlug }));
vi.mock("@/lib/api/apiClient", () => ({ apiPost }));

const card = (over: Record<string, unknown> = {}) => ({
  productId: "p1",
  slug: "oud-malaki",
  name: "OUD MALAKI",
  image: null,
  shortDescription: null,
  priceSummary: { price: 250, currencyCode: "AED", hasValidPrice: true },
  ...over,
});

function setup(cards: ReturnType<typeof card>[], addToBag = vi.fn(async () => true)) {
  const history: AssistantHistory = { signedIn: false, conversationId: null, messages: [] };
  const answer: AssistantChatResponse = {
    conversationId: null,
    lang: "en",
    reply: { intent: "PRODUCT_SEARCH", text: "Here you are.", cards, quickReplies: [], handoff: false },
  };
  render(
    <AssistantWidget
      zoneCode="URD1"
      locale="en"
      send={vi.fn(async () => answer) as never}
      loadHistory={async () => history}
      clearHistory={async () => undefined}
      addToBag={addToBag}
      handoff={vi.fn(async () => ({ ticketNumber: "T" }))}
    />,
  );
  return { addToBag, user: userEvent.setup() };
}

async function ask(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: /chat with our shopping assistant/i }));
  const box = await screen.findByLabelText("Your message");
  await user.type(box, "oud{enter}");
  await screen.findByText("Here you are.");
  // The products follow once the text is written out.
  await waitFor(() => expect(document.querySelector("[data-assistant-cards]")).not.toBeNull());
}

describe("remembering a signed-in customer's taste", () => {
  it("asks once after a product answer; yes is saved, and clearing the chat can forget it", async () => {
    const memory = {
      status: vi.fn(async () => "NOT_ASKED" as const),
      set: vi.fn(async (consent: boolean) => (consent ? ("GIVEN" as const) : ("DECLINED" as const))),
      forget: vi.fn(async () => undefined),
    };
    const history: AssistantHistory = { signedIn: true, conversationId: "c1", messages: [] };
    const answer: AssistantChatResponse = {
      conversationId: "c1",
      lang: "en",
      reply: { intent: "PRODUCT_SEARCH", text: "Here you are.", cards: [card()], quickReplies: [], handoff: false },
    };
    const send = vi.fn(async () => answer);
    render(
      <AssistantWidget
        zoneCode="URD1"
        locale="en"
        send={send as never}
        loadHistory={async () => history}
        clearHistory={async () => undefined}
        addToBag={vi.fn(async () => true)}
        handoff={vi.fn(async () => ({ ticketNumber: "T" }))}
        memory={memory}
      />,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /chat with our shopping assistant/i }));
    await waitFor(() => expect(memory.status).toHaveBeenCalled());
    const box = await screen.findByLabelText("Your message");
    await user.type(box, "oud{enter}");
    await screen.findByText(/Shall I remember the scents you like/);
    await user.click(screen.getByRole("button", { name: "Yes, remember" }));
    expect(memory.set).toHaveBeenCalledWith(true);
    await screen.findByText("Done. I'll remember what you like.");
    // Asked once only.
    await user.type(box, "rose{enter}");
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
    expect(screen.getAllByText(/Shall I remember the scents you like/)).toHaveLength(1);
    // Clearing the chat offers to forget the taste too.
    await user.click(screen.getByRole("button", { name: "Clear chat" }));
    const confirm = screen.getByRole("alertdialog", { name: "Clear chat" });
    await user.click(within(confirm).getByLabelText("Also forget my scent preferences"));
    await user.click(within(confirm).getByRole("button", { name: "Clear" }));
    await waitFor(() => expect(memory.forget).toHaveBeenCalledTimes(1));
    expect(await screen.findByText("I've forgotten your scent preferences.")).toBeInTheDocument();
  });
});

describe("the answer as it comes (G66)", () => {
  it("writes the wording in as it comes, then shows the products under it (user review 3 Dec)", async () => {
    const history: AssistantHistory = { signedIn: false, conversationId: null, messages: [] };
    let finish: (value: AssistantChatResponse) => void = () => undefined;
    const answer = (text: string): AssistantChatResponse => ({
      conversationId: null,
      lang: "en",
      reply: { intent: "PRODUCT_SEARCH", text, cards: [card()], quickReplies: ["Show more"], handoff: false },
    });
    let write: (sentence: string) => void = () => undefined;
    const send = vi.fn(
      (input: { onDraft?: (d: AssistantChatResponse) => void; onText?: (s: string) => void }) =>
        new Promise<AssistantChatResponse>((resolve) => {
          input.onDraft?.(answer("Here is 1 option that matches."));
          write = (sentence) => input.onText?.(sentence);
          finish = resolve;
        }),
    );
    render(
      <AssistantWidget
        zoneCode="URD1"
        locale="en"
        send={send as never}
        loadHistory={async () => history}
        clearHistory={async () => undefined}
        addToBag={vi.fn(async () => true)}
        handoff={vi.fn(async () => ({ ticketNumber: "T" }))}
      />,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /chat with our shopping assistant/i }));
    await user.type(await screen.findByLabelText("Your message"), "oud{enter}");
    // Dots where the wording will appear (our own sentence is not shown first, so nothing is swapped
    // later); the products wait for the text, and no buttons yet.
    await waitFor(() => expect(document.querySelector("[data-assistant-writing]")).not.toBeNull());
    expect(document.querySelector("[data-assistant-cards]")).toBeNull();
    expect(screen.queryByText("Here is 1 option that matches.")).toBeNull();
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
    // The wording is written in as it comes.
    act(() => write("Oud Malaki is a warm, "));
    expect(await screen.findByText(answerText(/Oud Malaki is a warm,/))).toBeInTheDocument();
    expect(document.querySelector("[data-assistant-writing]")).toBeNull();
    act(() => write("rich choice."));
    expect(await screen.findByText(answerText(/^Oud Malaki is a warm, rich choice\.$/))).toBeInTheDocument();
    // Written, but the answer is not complete yet: the products still wait.
    expect(document.querySelector("[data-assistant-cards]")).toBeNull();
    finish(answer("Oud Malaki is a warm, rich choice."));
    // Complete and written out: the products appear under the text.
    expect(await screen.findByText("Oud Malaki")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Show more" })).toBeInTheDocument();
    expect(screen.getByText(answerText(/^Oud Malaki is a warm, rich choice\.$/))).toBeInTheDocument();
    // Still one product card: the bubble was replaced, not added.
    expect(document.querySelectorAll("[data-assistant-cards] > *")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Show more" })).toBeInTheDocument();
  });
});

describe("products that cannot be ordered now", () => {
  it("an out-of-stock card says so and offers Notify me, never Add", async () => {
    const { user } = setup([card({ available: false })]);
    await ask(user);
    expect(screen.getByText("Out of stock")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add" })).toBeNull();
    expect(screen.getByRole("button", { name: "Notify me" })).toBeInTheDocument();
  });

  it("Notify me asks for the email in the chat and saves the shop's own back-in-stock alert", async () => {
    fetchProductBySlug.mockResolvedValue({ id: "p1", sku: "OURA040101", variantId: "v1", slug: "oud-malaki", title: "Oud Malaki" });
    apiPost.mockResolvedValue({});
    const { user } = setup([card({ available: false })]);
    await ask(user);
    await user.click(screen.getByRole("button", { name: "Notify me" }));
    await screen.findByText(/Oud Malaki is out of stock at the moment/);
    const form = screen.getByRole("form", { name: "Email me when available" });
    await user.type(within(form).getByLabelText("Email address"), "shopper@example.com");
    await waitFor(() => expect(within(form).getByRole("button", { name: "Notify me" })).toBeEnabled());
    await user.click(within(form).getByRole("button", { name: "Notify me" }));
    await screen.findByText(/We’ll email shopper@example.com/);
    expect(apiPost).toHaveBeenCalledWith(
      expect.stringContaining("/storefront/catalog/stock-alerts"),
      expect.objectContaining({ productId: "p1", sku: "OURA040101", email: "shopper@example.com" }),
      expect.anything(),
    );
  });

  it("when the cart refuses an item, the chat never says it was added, and offers the alert", async () => {
    const { user } = setup([card()], vi.fn(async () => false));
    await ask(user);
    await user.click(screen.getByRole("button", { name: "Add" }));
    await screen.findByText(/Oud Malaki can't be ordered right now/);
    expect(screen.queryByText(/to your bag\.$/)).toBeNull();
    expect(screen.queryByRole("link", { name: "View bag" })).toBeNull();
    expect(screen.getByRole("form", { name: "Email me when available" })).toBeInTheDocument();
    // The card is ready to try again, not stuck on "Added".
    expect(await screen.findByRole("button", { name: "Add" })).toBeEnabled();
  });

  it('"top 10": more than four products are a numbered list, every one shown', async () => {
    const ten = Array.from({ length: 10 }, (_, i) => card({ productId: `p${i}`, slug: `s${i}`, name: `Perfume ${i + 1}` }));
    const { user } = setup(ten);
    await ask(user);
    const list = document.querySelector("[data-assistant-ranked]") as HTMLElement;
    expect(list).not.toBeNull();
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(10);
    expect(rows[9]).toHaveTextContent("10");
    expect(rows[9]).toHaveTextContent("Perfume 10");
    expect(within(list).getAllByRole("button", { name: "Add" })).toHaveLength(10);
  });

  it("a perfume in several sizes asks which size, then adds that one", async () => {
    const sized = card({
      productId: "l15",
      slug: "layali-cpo-15ml",
      name: "LAYALI",
      sizes: [
        { productId: "l15", slug: "layali-cpo-15ml", label: "CPO 15 ML", priceSummary: { price: 80, currencyCode: "AED", hasValidPrice: true } },
        { productId: "l30", slug: "layali-cpo-30ml", label: "CPO 30 ML", priceSummary: { price: 140, currencyCode: "AED", hasValidPrice: true } },
        { productId: "l60", slug: "layali-cpo-60ml", label: "CPO 60 ML", priceSummary: null, available: false },
      ],
    });
    const addToBag = vi.fn(async () => true);
    const { user } = setup([sized], addToBag);
    await ask(user);
    await user.click(screen.getByRole("button", { name: "Add" }));
    // Nothing is added until a size is chosen.
    expect(addToBag).not.toHaveBeenCalled();
    const sizes = screen.getByRole("group", { name: "Choose a size" });
    expect(within(sizes).getByRole("button", { name: /CPO 60 ML/ })).toBeDisabled();
    await user.click(within(sizes).getByRole("button", { name: /CPO 30 ML/ }));
    await waitFor(() =>
      expect(addToBag).toHaveBeenCalledWith(expect.objectContaining({ slug: "layali-cpo-30ml", price: 140 })),
    );
    expect(await screen.findByRole("button", { name: "Added" })).toBeInTheDocument();
  });

  it("a card without a photo keeps the same photo area, so the grid lines up", async () => {
    const { user } = setup([card(), card({ productId: "p2", slug: "b", name: "B", image: "https://cdn/x.jpg" })]);
    await ask(user);
    expect(document.querySelector("[data-assistant-no-photo]")).not.toBeNull();
  });
});
