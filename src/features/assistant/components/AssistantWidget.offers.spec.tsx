import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AssistantWidget } from "./AssistantWidget";
import type { AssistantChatResponse, AssistantHistory, AssistantOfferCard } from "../types";

vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({ usePathname: () => "/products", useRouter: () => ({ push: vi.fn() }) }));

const eid: AssistantOfferCard = {
  campaignCode: "EID",
  title: "Eid offer",
  benefit: "20% off perfume oils",
  qualify: "",
  needsCode: true,
  code: "EID20",
  signInToUse: false,
  endsOn: "7 December",
  path: "/offers/EID",
};

function setup(send: ReturnType<typeof vi.fn>, history: AssistantHistory) {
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
  return userEvent.setup();
}

const openChat = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("button", { name: /chat with our shopping assistant/i }));
  return screen.findByRole("dialog", { name: "Swiss Arabian AI Advisor" });
};

describe("AssistantWidget: offers as cards (UAE-G155)", () => {
  it("draws the answer's offers as cards under its text, with the code and the offer's page", async () => {
    const response: AssistantChatResponse = {
      conversationId: "conv-1",
      lang: "en",
      reply: {
        intent: "DISCOUNT",
        text: "There is 1 offer on right now:",
        cards: [],
        offers: [eid],
        quickReplies: [],
        handoff: false,
      },
    };
    const send = vi.fn(async () => response);
    const user = setup(send, { signedIn: false, conversationId: null, messages: [] });
    const panel = await openChat(user);
    await user.type(await screen.findByLabelText("Your message"), "any offers?");
    await user.click(screen.getByRole("button", { name: "Send" }));
    const list = await within(panel).findByRole("list", { name: "Current offers" });
    expect(within(list).getByText("EID20")).toBeInTheDocument();
    expect(within(list).getByText("Ends 7 December")).toBeInTheDocument();
    expect(within(list).getByRole("link", { name: "Shop the offer" })).toHaveAttribute("href", "/offers/EID");
  });

  it("shows the offers of a reopened chat as the server read them again", async () => {
    const user = setup(vi.fn(), {
      signedIn: true,
      conversationId: "conv-1",
      messages: [{ role: "assistant", text: "There is 1 offer on right now:", at: "2026-12-04T10:00:00.000Z", offers: [eid] }],
    });
    const panel = await openChat(user);
    const list = await within(panel).findByRole("list", { name: "Current offers" });
    expect(within(list).getByText("Eid offer")).toBeInTheDocument();
  });
});
