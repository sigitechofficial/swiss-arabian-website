import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AssistantWidget } from "./AssistantWidget";
import type { AssistantReturnFlowApi } from "../api/assistant.service";
import type { AssistantChatResponse, AssistantFlowView, AssistantHistory } from "../types";

vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const items: AssistantFlowView = {
  flowId: "g1",
  kind: "RETURN",
  status: "OPEN",
  step: "PICK_ITEMS",
  expiresAt: "2026-11-26T14:00:00.000Z",
  guest: true,
  lines: [],
};
const notFound: AssistantFlowView = {
  flowId: null,
  kind: "RETURN",
  status: "CANCELLED",
  step: "PICK_ORDER",
  expiresAt: "2026-11-26T14:00:00.000Z",
  refusal: { code: "GUEST_ORDER_NOT_FOUND" },
};

/** A guest asks to return an order: the reply offers the button that opens the order check. */
const askedToReturn: AssistantChatResponse = {
  conversationId: null,
  lang: "en",
  reply: {
    intent: "RETURN_ELIGIBILITY",
    text: "Sure. Check your order first.",
    cards: [],
    quickReplies: [],
    handoff: false,
    actions: [{ type: "GUEST_RETURN", label: "Start a return or exchange" }],
  },
} as AssistantChatResponse;

function setup(
  start: AssistantReturnFlowApi["start"],
  send: () => Promise<AssistantChatResponse> = vi.fn(async () => askedToReturn),
) {
  const flow: AssistantReturnFlowApi = {
    start,
    active: vi.fn(async () => null),
    step: vi.fn(async () => items),
    confirm: vi.fn(async () => items),
    cancel: vi.fn(async () => items),
  };
  const history: AssistantHistory = { signedIn: false, conversationId: null, messages: [], saved: true, retentionDays: 30 };
  render(
    <AssistantWidget
      zoneCode="UAE"
      locale="en"
      send={send}
      loadHistory={async () => history}
      clearHistory={async () => undefined}
      addToBag={vi.fn(async () => true)}
      handoff={vi.fn()}
      returnFlow={flow}
    />,
  );
  return { flow, user: userEvent.setup() };
}

async function openForm(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: /chat with our shopping assistant/i }));
  // There is no standing link: the guest asks, and the reply's button opens the order check.
  await user.type(await screen.findByLabelText("Your message"), "I want to return my order");
  await user.click(screen.getByRole("button", { name: "Send" }));
  await user.click(await screen.findByRole("button", { name: "Start a return or exchange" }));
}

describe("a guest's return in the chat", () => {
  it("proves the order by number and code, and starts the request with them", async () => {
    const start = vi.fn(async () => items);
    const { user } = setup(start);
    await openForm(user);
    await user.type(screen.getByLabelText("Order number"), "UAE-ABC-123");
    await user.type(screen.getByLabelText("Email or phone used at checkout"), "sara@example.com");
    await user.click(screen.getByRole("radio", { name: "Exchange" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(start).toHaveBeenCalledWith(
      { zoneCode: "UAE", locale: "en", orderNumber: "UAE-ABC-123", code: "sara@example.com" },
      "EXCHANGE",
    );
    await waitFor(() => expect(document.querySelector("[data-assistant-flow]")).not.toBeNull());
  });

  it("needs both fields before it continues", async () => {
    const { user } = setup(vi.fn(async () => items));
    await openForm(user);
    await user.type(screen.getByLabelText("Order number"), "UAE-ABC-123");
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  });

  it("says one neutral thing when the order or code is wrong", async () => {
    const { user } = setup(vi.fn(async () => notFound));
    await openForm(user);
    await user.type(screen.getByLabelText("Order number"), "UAE-NOPE");
    await user.type(screen.getByLabelText("Email or phone used at checkout"), "other@example.com");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText(/could not find an order with that number and contact/i)).toBeInTheDocument();
  });

  it("sends the code with each step and offers no way back at the items", async () => {
    const start = vi.fn(async () => items);
    const { flow, user } = setup(start);
    await openForm(user);
    await user.type(screen.getByLabelText("Order number"), "UAE-ABC-123");
    await user.type(screen.getByLabelText("Email or phone used at checkout"), "sara@example.com");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(document.querySelector("[data-assistant-flow]")).not.toBeNull());
    expect(screen.queryByRole("button", { name: /back/i })).toBeNull();
    await user.click(screen.getByRole("button", { name: /stop/i }));
    expect(flow.cancel).toHaveBeenCalledWith(expect.objectContaining({ code: "sara@example.com" }), "g1");
  });

  it("opens the same form from the button in a reply when a guest asks to return", async () => {
    const reply: AssistantChatResponse = {
      conversationId: "c1",
      lang: "en",
      reply: {
        intent: "RETURN_ELIGIBILITY",
        text: "Ordered as a guest? I can help you start it here.",
        cards: [],
        quickReplies: [],
        handoff: false,
        actions: [{ type: "GUEST_RETURN", label: "Return or exchange my order" }],
      },
    };
    const { user } = setup(vi.fn(async () => items), vi.fn(async () => reply));
    await user.click(screen.getByRole("button", { name: /chat with our shopping assistant/i }));
    await user.type(await screen.findByLabelText("Your message"), "I want to return my order");
    await user.click(screen.getByRole("button", { name: "Send" }));
    await user.click(await screen.findByRole("button", { name: "Return or exchange my order" }));
    expect(await screen.findByLabelText("Order number")).toBeInTheDocument();
  });
});
