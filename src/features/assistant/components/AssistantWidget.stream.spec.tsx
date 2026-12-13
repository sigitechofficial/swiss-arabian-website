import { describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApiClientError } from "@/lib/api/apiError";
import { AssistantWidget } from "./AssistantWidget";
import type { AssistantSendInput } from "../api/assistant.service";
import type { AssistantChatResponse, AssistantHistory } from "../types";

// Prices by the real display rule, without a discovery request (D56: each price asks for itself).
vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => import("@/test/displayPriceMock"));

vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("@/features/catalog/api/catalog.service", () => ({ fetchProductBySlug: vi.fn() }));
vi.mock("@/lib/api/apiClient", () => ({ apiPost: vi.fn() }));

/** An answer by its whole text (product names in it are set in bold, a separate element). */
const answerText = (pattern: RegExp) => (_: string, el: Element | null) =>
  el?.hasAttribute("data-reply-text") === true && pattern.test(el.textContent ?? "");

const card = {
  productId: "p1",
  slug: "oud-malaki",
  name: "OUD MALAKI",
  image: null,
  shortDescription: null,
  priceSummary: { price: 250, currencyCode: "AED", hasValidPrice: true },
};

const answer = (text: string, cards: (typeof card)[] = []): AssistantChatResponse => ({
  conversationId: null,
  lang: "en",
  reply: { intent: cards.length ? "PRODUCT_SEARCH" : "POLICY", text, cards, quickReplies: [], handoff: false },
});

/**
 * A send whose answer the test drives: the draft, sentences, reset, then the final answer or a failure.
 * Like the real request, it rejects with an AbortError when its signal fires.
 */
function controlledSend() {
  const state: {
    input: AssistantSendInput | null;
    finish: (value: AssistantChatResponse) => void;
    fail: (error: unknown) => void;
  } = { input: null, finish: () => undefined, fail: () => undefined };
  const send = vi.fn(
    (input: AssistantSendInput) =>
      new Promise<AssistantChatResponse>((resolve, reject) => {
        state.input = input;
        state.finish = resolve;
        state.fail = reject;
        input.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      }),
  );
  return { send, state };
}

function setup(send: ReturnType<typeof vi.fn>) {
  const history: AssistantHistory = { signedIn: false, conversationId: null, messages: [] };
  const view = render(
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
  return { ...view, user: userEvent.setup() };
}

async function ask(user: ReturnType<typeof userEvent.setup>, send: ReturnType<typeof vi.fn>) {
  await user.click(screen.getByRole("button", { name: /chat with our shopping assistant/i }));
  await user.type(await screen.findByLabelText("Your message"), "oud{enter}");
  await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
}

const drafting = () => document.querySelectorAll("[data-drafting]");
const assistantBubbles = () => document.querySelectorAll('[data-bubble="assistant"]');

describe("Stop and closing cancel the answer on its way (W-10.3)", () => {
  it("Stop aborts the request, says it stopped, shows no error and leaves no dots turning", async () => {
    const { send, state } = controlledSend();
    const { user } = setup(send);
    await ask(user, send);
    act(() => state.input?.onDraft?.(answer("Ours.", [card])));
    await waitFor(() => expect(drafting()).toHaveLength(1));
    const signal = state.input?.signal;
    expect(signal?.aborted).toBe(false);
    await user.click(screen.getByRole("button", { name: "Stop" }));
    expect(signal?.aborted).toBe(true);
    expect(await screen.findByText(/^Stopped\./)).toBeInTheDocument();
    expect(screen.queryByText(/something went wrong/i)).toBeNull();
    expect(drafting()).toHaveLength(0);
    expect(document.querySelector("[data-assistant-writing]")).toBeNull();
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
    // Ready for the next question at once.
    await user.type(screen.getByLabelText("Your message"), "rose{enter}");
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
  });

  it("Stop keeps what was already written, no longer drafting", async () => {
    const { send, state } = controlledSend();
    const { user } = setup(send);
    await ask(user, send);
    act(() => {
      state.input?.onDraft?.(answer("Ours.", [card]));
      state.input?.onText?.("Oud Malaki is warm.");
    });
    expect(await screen.findByText(answerText(/Oud Malaki is warm\./))).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Stop" }));
    expect(drafting()).toHaveLength(0);
    expect(screen.getByText(answerText(/^Oud Malaki is warm\.$/))).toBeInTheDocument();
  });

  it("closing the chat aborts the request", async () => {
    const { send, state } = controlledSend();
    const { user } = setup(send);
    await ask(user, send);
    act(() => state.input?.onDraft?.(answer("Ours.", [card])));
    await user.click(screen.getByRole("button", { name: "Close chat" }));
    expect(state.input?.signal?.aborted).toBe(true);
    // Opened again: stopped as with Stop, no error, nothing left half-way.
    await user.click(screen.getByRole("button", { name: /chat with our shopping assistant/i }));
    expect(await screen.findByText(/^Stopped\./)).toBeInTheDocument();
    expect(screen.queryByText(/something went wrong/i)).toBeNull();
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
    expect(drafting()).toHaveLength(0);
  });

  it("Escape closes the chat and aborts the request", async () => {
    const { send, state } = controlledSend();
    const { user } = setup(send);
    await ask(user, send);
    await user.keyboard("{Escape}");
    expect(state.input?.signal?.aborted).toBe(true);
  });

  it("leaving the page (the chat unmounts) aborts the request", async () => {
    const { send, state } = controlledSend();
    const { user, unmount } = setup(send);
    await ask(user, send);
    unmount();
    expect(state.input?.signal?.aborted).toBe(true);
  });

  it("Stop keeps a draft that shows only products (no text yet), no longer drafting", async () => {
    const { send, state } = controlledSend();
    const { user } = setup(send);
    await ask(user, send);
    act(() => state.input?.onDraft?.(answer("Ours.", [card])));
    await waitFor(() => expect(drafting()).toHaveLength(1));
    const before = assistantBubbles().length;
    await user.click(screen.getByRole("button", { name: "Stop" }));
    expect(drafting()).toHaveLength(0);
    // The products bubble stays (plus the "Stopped." line).
    expect(assistantBubbles().length).toBe(before + 1);
    expect(document.querySelector('a[href*="oud-malaki"]')).not.toBeNull();
  });

  it("an answer that arrives after the chat unmounted is dropped", async () => {
    const { send, state } = controlledSend();
    const { user, unmount } = setup(send);
    await ask(user, send);
    unmount();
    // Should the request still resolve, nothing is drawn (and no state is set on an unmounted chat).
    expect(() => state.finish(answer("Late.", [card]))).not.toThrow();
    expect(screen.queryByText("Late.")).toBeNull();
  });

  it("an abort that was not asked for in the chat is not shown as an error", async () => {
    const { send, state } = controlledSend();
    const { user } = setup(send);
    await ask(user, send);
    act(() => state.input?.onDraft?.(answer("Ours.", [card])));
    act(() => state.fail(new DOMException("Aborted", "AbortError")));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Stop" })).toBeNull());
    expect(screen.queryByText(/something went wrong/i)).toBeNull();
    expect(drafting()).toHaveLength(0);
  });
});

describe("a failure in the middle of the answer (W-10.3)", () => {
  it("an error after the draft clears the drafting state and says something went wrong", async () => {
    const { send, state } = controlledSend();
    const { user } = setup(send);
    await ask(user, send);
    act(() => state.input?.onDraft?.(answer("Ours.", [card])));
    await waitFor(() => expect(drafting()).toHaveLength(1));
    act(() => state.fail(new ApiClientError(500, { code: "ASSISTANT_FAILED" })));
    expect(await screen.findByText(/something went wrong/i)).toBeInTheDocument();
    expect(drafting()).toHaveLength(0);
    expect(document.querySelector("[data-assistant-writing]")).toBeNull();
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
    // The draft's products stay (they were shown), no longer drafting; then the error is said.
    expect(assistantBubbles()).toHaveLength(3); // the greeting, the products and the error
  });

  it("a connection lost while sentences were coming keeps the text written and ends the drafting", async () => {
    const { send, state } = controlledSend();
    const { user } = setup(send);
    await ask(user, send);
    act(() => {
      state.input?.onDraft?.(answer("Ours.", [card]));
      state.input?.onText?.("Half an answer.");
    });
    expect(await screen.findByText(answerText(/Half an answer\./))).toBeInTheDocument();
    act(() => state.fail(new TypeError("network error")));
    expect(await screen.findByText(/something went wrong/i)).toBeInTheDocument();
    expect(drafting()).toHaveLength(0);
    expect(screen.getByLabelText("Your message")).not.toBeDisabled();
  });
});

describe("reset and answers without products (W-10.3, W-10.4)", () => {
  it("reset forgets the sentences so far but keeps the draft's products; the new wording and the final follow", async () => {
    const { send, state } = controlledSend();
    const { user } = setup(send);
    await ask(user, send);
    act(() => {
      state.input?.onDraft?.(answer("Ours.", [card]));
      state.input?.onText?.("A first try. ");
    });
    expect(await screen.findByText(answerText(/A first try\./))).toBeInTheDocument();
    act(() => state.input?.onReset?.());
    await waitFor(() => expect(screen.queryByText(answerText(/A first try\./))).toBeNull());
    // The draft stays: still one answer bubble, drafting, with its dots.
    expect(drafting()).toHaveLength(1);
    expect(document.querySelector("[data-assistant-writing]")).not.toBeNull();
    act(() => state.input?.onText?.("Oud Malaki is warm."));
    expect(await screen.findByText(answerText(/^Oud Malaki is warm\.$/))).toBeInTheDocument();
    act(() => state.finish(answer("Oud Malaki is warm.", [card])));
    await waitFor(() => expect(document.querySelectorAll("[data-assistant-cards] > *")).toHaveLength(1));
    expect(screen.queryByText(/A first try/)).toBeNull();
  });

  it("a policy answer's draft (no products) draws no empty bubble; its first sentence does", async () => {
    const { send, state } = controlledSend();
    const { user } = setup(send);
    await ask(user, send);
    const before = assistantBubbles().length;
    // What the backend sends for a policy answer: our own wording, no products.
    act(() => state.input?.onDraft?.(answer("Returns are accepted within 14 days.")));
    expect(assistantBubbles()).toHaveLength(before);
    expect(drafting()).toHaveLength(0);
    // The "working" line with its dots stays meanwhile.
    expect(screen.getByText("Searching our collection…")).toBeInTheDocument();
    act(() => state.input?.onText?.("You can return it within 14 days."));
    expect(await screen.findByText(answerText(/You can return it within 14 days\./))).toBeInTheDocument();
    expect(assistantBubbles()).toHaveLength(before + 1);
    // A reset takes the policy bubble away again rather than leaving it empty.
    act(() => state.input?.onReset?.());
    await waitFor(() => expect(assistantBubbles()).toHaveLength(before));
    act(() => state.finish(answer("You can return it within 14 days.")));
    expect(await screen.findByText(answerText(/^You can return it within 14 days\.$/))).toBeInTheDocument();
    expect(assistantBubbles()).toHaveLength(before + 1);
  });

  it("sentences with no draft at all still make one bubble", async () => {
    const { send, state } = controlledSend();
    const { user } = setup(send);
    await ask(user, send);
    const before = assistantBubbles().length;
    act(() => {
      state.input?.onText?.("One. ");
      state.input?.onText?.("Two.");
    });
    expect(await screen.findByText(answerText(/^One\. Two\.$/))).toBeInTheDocument();
    expect(assistantBubbles()).toHaveLength(before + 1);
  });
});
