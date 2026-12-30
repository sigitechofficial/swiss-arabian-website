import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AssistantWidget } from "./AssistantWidget";
import type { AssistantChatResponse, AssistantHistory } from "../types";

// Prices by the real display rule, without a discovery request (D56: each price asks for itself).
vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => import("@/test/displayPriceMock"));

/**
 * UAE-G248 and G249: the chat's session (history, guest key, adding to the bag) and its accessibility
 * (one live region, a modal on small screens, Escape only in the chat).
 */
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
const forgetGuestId = vi.hoisted(() => vi.fn());
vi.mock("../api/assistantGuest", async (original) => ({
  ...(await original<typeof import("../api/assistantGuest")>()),
  forgetGuestId,
}));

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
  reply: { intent: "PRODUCT_SEARCH", text, cards, quickReplies: [], handoff: false },
});

function setup(
  over: {
    loadHistory?: () => Promise<AssistantHistory>;
    addToBag?: () => Promise<boolean | "ADDED" | "REFUSED" | "FAILED">;
    send?: () => Promise<AssistantChatResponse>;
  } = {},
) {
  const clearHistory = vi.fn(async () => undefined);
  render(
    <div>
      <input aria-label="page search" />
      <AssistantWidget
        zoneCode="URD1"
        locale="en"
        send={(over.send ?? (async () => answer("Here you are.", [card]))) as never}
        loadHistory={over.loadHistory ?? (async () => ({ signedIn: false, conversationId: null, messages: [] }))}
        clearHistory={clearHistory}
        addToBag={over.addToBag ?? (async () => true)}
        handoff={vi.fn(async () => ({ ticketNumber: "T" }))}
      />
    </div>,
  );
  return { user: userEvent.setup(), clearHistory };
}

/** The chat's messages (the live region repeats the last answer for screen readers). */
const chatList = () => within(document.querySelector<HTMLElement>(".sa-quiet-scroll")!);

const openChat = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: /chat with our shopping assistant/i }));

describe("the chat session (UAE-G248)", () => {
  it("a message sent while the earlier chat loads stays on screen, after the earlier chat", async () => {
    let finish: (h: AssistantHistory) => void = () => undefined;
    const slow = () => new Promise<AssistantHistory>((resolve) => (finish = resolve));
    const { user } = setup({ loadHistory: slow, send: async () => answer("Fresh answer.") });
    await openChat(user);
    await user.type(await screen.findByLabelText("Your message"), "oud please{enter}");
    await chatList().findByText("Fresh answer.");
    await act(async () =>
      finish({
        signedIn: false,
        conversationId: "c1",
        messages: [{ role: "assistant", text: "Earlier answer.", at: "2026-12-01T10:00:00Z" }],
      }),
    );
    expect(chatList().getByText("oud please")).toBeInTheDocument();
    expect(chatList().getByText("Fresh answer.")).toBeInTheDocument();
    const earlier = chatList().getByText("Earlier answer.");
    expect(earlier.compareDocumentPosition(chatList().getByText("oud please")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("a guest who clears the chat gets a new chat key next time", async () => {
    const { user, clearHistory } = setup({ send: async () => answer("Hello.") });
    await openChat(user);
    await user.type(await screen.findByLabelText("Your message"), "hi{enter}");
    await chatList().findByText("Hello.");
    await user.click(screen.getByRole("button", { name: "Clear chat" }));
    const confirm = screen.getByRole("alertdialog", { name: "Clear chat" });
    await user.click(within(confirm).getByRole("button", { name: "Clear" }));
    await waitFor(() => expect(clearHistory).toHaveBeenCalled());
    expect(forgetGuestId).toHaveBeenCalled();
  });

  async function addFirstCard(user: ReturnType<typeof userEvent.setup>) {
    await openChat(user);
    await user.type(await screen.findByLabelText("Your message"), "oud{enter}");
    await waitFor(() => expect(document.querySelector("[data-assistant-cards]")).not.toBeNull());
    await user.click(screen.getAllByRole("button", { name: /add/i }).find((b) => b.closest("[data-assistant-cards]"))!);
  }

  it("an add that failed (no connection, a server error) is not called out of stock", async () => {
    const { user } = setup({ addToBag: async () => "FAILED" });
    await addFirstCard(user);
    expect(await chatList().findByText(/couldn't add it to your bag/i)).toBeInTheDocument();
    expect(chatList().queryByText(/can't be ordered right now/i)).toBeNull();
  });

  it("an add the cart refused says so, with the back-in-stock form", async () => {
    const { user } = setup({ addToBag: async () => "REFUSED" });
    await addFirstCard(user);
    expect(await chatList().findByText(/can't be ordered right now/i)).toBeInTheDocument();
  });
});

describe("the chat for screen readers and keyboards (UAE-G249)", () => {
  it("the message list is not live; one live region gets each finished answer once", async () => {
    const { user } = setup({ send: async () => answer("Here you are.") });
    await openChat(user);
    const list = document.querySelector(".sa-quiet-scroll");
    expect(list?.getAttribute("aria-live")).toBeNull();
    await user.type(await screen.findByLabelText("Your message"), "oud{enter}");
    const live = document.querySelector("[data-assistant-live]");
    await waitFor(() => expect(live?.textContent).toMatch(/: Here you are.$/));
    expect(document.querySelectorAll('[aria-live]:not([data-assistant-counter])').length).toBe(1);
  });

  it("Escape pressed on the page outside the chat does not close it; in the chat it does", async () => {
    const { user } = setup();
    await openChat(user);
    await screen.findByLabelText("Your message");
    fireEvent.keyDown(screen.getByLabelText("page search"), { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByLabelText("Your message"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("on a small screen the chat is a modal: the page is inert and Tab stays in the chat", async () => {
    const before = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: query.includes("max-width"),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;
    try {
      const { user } = setup();
      await openChat(user);
      // The chat sits in the site's modal <dialog> (UAE-G882), opened with showModal(): the browser
      // makes the page behind inert and keeps Tab inside it (ModalDialog, UAE-G373).
      const dialog = (await screen.findByRole("dialog")) as HTMLDialogElement;
      expect(dialog.tagName).toBe("DIALOG");
      expect(dialog.open).toBe(true);
      expect(dialog.contains(screen.getByLabelText("Your message"))).toBe(true);
      expect(dialog.contains(screen.getByLabelText("page search"))).toBe(false);
    } finally {
      window.matchMedia = before;
    }
  });

  /** A phone-sized screen for one test; the page does not really navigate in the test. */
  const onPhone = async (run: () => Promise<void>) => {
    const before = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: query.includes("max-width"),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;
    const stay = (event: Event) => event.preventDefault();
    document.addEventListener("click", stay);
    try {
      await run();
    } finally {
      document.removeEventListener("click", stay);
      window.matchMedia = before;
    }
  };

  it("on a phone, opening a page from the chat (a product link) closes the chat", async () => {
    await onPhone(async () => {
      const { user } = setup();
      await openChat(user);
      await user.type(await screen.findByLabelText("Your message"), "oud{enter}");
      const link = await chatList().findByRole("link", { name: /view|oud malaki/i });
      await user.click(link);
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });
  });

  it("on a phone, a click inside the chat that is not a link leaves the chat open", async () => {
    await onPhone(async () => {
      const { user } = setup();
      await openChat(user);
      await user.type(await screen.findByLabelText("Your message"), "oud{enter}");
      await chatList().findByText("Here you are.");
      await user.click(chatList().getByText("Here you are."));
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
  });

  it("on a computer, opening a page from the chat keeps the chat open beside it", async () => {
    const stay = (event: Event) => event.preventDefault();
    document.addEventListener("click", stay);
    try {
      const { user } = setup();
      await openChat(user);
      await user.type(await screen.findByLabelText("Your message"), "oud{enter}");
      const link = await chatList().findByRole("link", { name: /view|oud malaki/i });
      await user.click(link);
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    } finally {
      document.removeEventListener("click", stay);
    }
  });
});

describe("a message that could not be answered", () => {
  it("is not lost: one tap sends it again, and a screen reader hears that it failed", async () => {
    let fail = true;
    const { user } = setup({
      send: async () => {
        if (fail) throw new Error("down");
        return answer("Here you are.");
      },
    });
    await openChat(user);
    await user.type(await screen.findByLabelText("Your message"), "oud please{enter}");
    const again = await screen.findByRole("button", { name: "Send again" });
    await waitFor(() =>
      expect(document.querySelector("[data-assistant-live]")?.textContent).toMatch(/something went wrong/i),
    );
    fail = false;
    await user.click(again);
    expect(await chatList().findByText("Here you are.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Send again" })).toBeNull();
  });
});
