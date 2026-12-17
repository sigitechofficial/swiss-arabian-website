import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AssistantWidget } from "./AssistantWidget";
import type { AssistantChatResponse, AssistantHistory } from "../types";

vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

// The bag card reads the cart and promotions; here only how many times it is drawn matters.
vi.mock("./ChatBag", () => ({ ChatBag: () => <div data-chat-bag /> }));

const answer: AssistantChatResponse = {
  conversationId: null,
  lang: "en",
  reply: { intent: "CONTACT", text: "Here is how to reach us.", cards: [], quickReplies: [], handoff: false },
};

function setup(send = vi.fn(async () => answer)) {
  const history: AssistantHistory = { signedIn: false, conversationId: null, messages: [] };
  render(
    <AssistantWidget
      zoneCode="UAE"
      locale="en"
      send={send as never}
      loadHistory={async () => history}
      clearHistory={async () => undefined}
      addToBag={vi.fn(async () => true)}
      handoff={vi.fn(async () => ({ ticketNumber: "TKT-1" }))}
    />,
  );
  return { send, user: userEvent.setup() };
}

const open = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("button", { name: /chat with our shopping assistant/i }));
  return screen.findByRole("dialog", { name: "Swiss Arabian AI Advisor" });
};

describe("AssistantWidget: how it looks", () => {
  it("shows it is online in the header, and says under the input that it is an AI assistant", async () => {
    const { user } = setup();
    const panel = await open(user);
    expect(within(panel).getByText("Online")).toBeInTheDocument();
    expect(within(panel).getByText(/AI advisor\. It can make mistakes/)).toBeInTheDocument();
    // A face for the assistant (never a person's photo), with the online dot, in the header.
    expect(panel.querySelector("header [data-assistant-avatar]")).not.toBeNull();
    expect(panel.querySelector("header [data-assistant-online]")).not.toBeNull();
  });

  it("shows the bag once however many times the bag icon is tapped", async () => {
    const { user } = setup();
    const panel = await open(user);
    const bagButton = panel.querySelector("[data-assistant-bag-button]") as HTMLElement;
    for (let i = 0; i < 9; i += 1) await user.click(bagButton);
    expect(within(panel).getAllByText("Your bag")).toHaveLength(1);
    expect(panel.querySelectorAll("[data-chat-bag]")).toHaveLength(1);
  });

  it("brings the bag down into view every time the bag icon is tapped, after a message was sent too", async () => {
    const scrollTo = vi.fn();
    const original = HTMLElement.prototype.scrollTo;
    HTMLElement.prototype.scrollTo = scrollTo as never;
    try {
      const { user } = setup();
      const panel = await open(user);
      const input = within(panel).getByRole("textbox");
      await user.type(input, "where do you ship{Enter}");
      await within(panel).findByText("Here is how to reach us.");
      const bagButton = panel.querySelector("[data-assistant-bag-button]") as HTMLElement;
      scrollTo.mockClear();
      await user.click(bagButton);
      expect(within(panel).getAllByText("Your bag")).toHaveLength(1);
      expect(scrollTo).toHaveBeenCalled();
      scrollTo.mockClear();
      await user.click(bagButton);
      expect(scrollTo).toHaveBeenCalled();
    } finally {
      HTMLElement.prototype.scrollTo = original;
    }
  });

  it("greets with the suggestions as tiles the shopper can tap", async () => {
    const { send, user } = setup();
    const panel = await open(user);
    const tiles = await within(panel).findByText("Track my order");
    expect(tiles.closest("[data-assistant-suggestions]")).not.toBeNull();
    await user.click(tiles);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ message: "Track my order" }));
  });

  it("shows the shop's categories as photo tiles; a tap asks for that category", async () => {
    const send = vi.fn(async () => answer);
    const history: AssistantHistory = { signedIn: false, conversationId: null, messages: [] };
    render(
      <AssistantWidget
        zoneCode="UAE"
        locale="en"
        send={send as never}
        loadHistory={async () => history}
        clearHistory={async () => undefined}
        addToBag={vi.fn(async () => true)}
        handoff={vi.fn(async () => ({ ticketNumber: "TKT-1" }))}
        browse={[
          { label: "Perfume Oils", image: "https://cdn/oils.jpg", href: "/collections/perfume-oil" },
          { label: "Men", image: "https://cdn/men.jpg", href: "/collections/men" },
        ]}
      />,
    );
    const user = userEvent.setup();
    const panel = await open(user);
    const tiles = await within(panel).findByText("Shop by category");
    expect(tiles.closest("[data-assistant-browse]")).not.toBeNull();
    await user.click(within(panel).getByRole("button", { name: "Perfume Oils" }));
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ message: "Show me Perfume Oils" }));
  });

  it("has no separate customer-care button: the assistant hands over itself when a person is needed", async () => {
    const { user } = setup();
    const panel = await open(user);
    await within(panel).findByText("Track my order");
    expect(within(panel).queryByRole("button", { name: "Customer care" })).toBeNull();
    expect(panel.querySelector("[data-assistant-disclaimer]")).not.toBeNull();
  });

  it("gives each assistant message a face, but not the shopper's own", async () => {
    const { user } = setup();
    const panel = await open(user);
    await user.type(await within(panel).findByLabelText("Your message"), "hello");
    await user.click(within(panel).getByRole("button", { name: "Send" }));
    await within(panel).findByText("Here is how to reach us.");
    const rows = [...panel.querySelectorAll("[data-bubble]")];
    const faceOf = (bubble: Element) => bubble.parentElement?.parentElement?.querySelector("[data-assistant-avatar]");
    expect(rows.filter((b) => b.getAttribute("data-bubble") === "user").every((b) => !faceOf(b))).toBe(true);
    expect(rows.filter((b) => b.getAttribute("data-bubble") === "assistant").every((b) => Boolean(faceOf(b)))).toBe(true);
  });
});
