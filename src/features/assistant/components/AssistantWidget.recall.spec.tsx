import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AssistantWidget } from "./AssistantWidget";
import type { AssistantChatResponse, AssistantHistory } from "../types";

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


async function open() {
  const history: AssistantHistory = { signedIn: false, conversationId: null, messages: [] };
  const send = vi.fn(async (): Promise<AssistantChatResponse> => ({
    conversationId: null,
    lang: "en",
    reply: { intent: "OFFTOPIC", text: "Okay.", cards: [], quickReplies: [], handoff: false },
  }));
  render(
    <AssistantWidget
      zoneCode="UAE"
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
  const box = (await screen.findByLabelText("Your message")) as HTMLTextAreaElement;
  for (const [i, text] of ["first question", "second question"].entries()) {
    await user.type(box, `${text}{enter}`);
    // The next message goes once the answer to this one is in.
    await waitFor(() => expect(screen.getAllByText("Okay.")).toHaveLength(i + 1));
  }
  expect(send).toHaveBeenCalledTimes(2);
  return { user, box };
}

/** Up and Down in the message box bring back what was sent before, newest first. */
describe("message box: earlier messages with the arrow keys", () => {
  it("Up steps back through sent messages, Down returns to what was being typed", async () => {
    const { user, box } = await open();
    await user.type(box, "draft");
    await user.keyboard("{ArrowUp}");
    await waitFor(() => expect(box).toHaveValue("second question"));
    await user.keyboard("{ArrowUp}");
    await waitFor(() => expect(box).toHaveValue("first question"));
    // Nothing older: stays on the oldest.
    await user.keyboard("{ArrowUp}");
    expect(box).toHaveValue("first question");
    await user.keyboard("{ArrowDown}");
    await waitFor(() => expect(box).toHaveValue("second question"));
    await user.keyboard("{ArrowDown}");
    await waitFor(() => expect(box).toHaveValue("draft"));
  });

  it("Down without stepping back does nothing", async () => {
    const { user, box } = await open();
    await user.type(box, "new");
    await user.keyboard("{ArrowDown}");
    expect(box).toHaveValue("new");
  });
});
