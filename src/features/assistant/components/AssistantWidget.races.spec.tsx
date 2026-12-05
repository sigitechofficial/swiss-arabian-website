import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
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

/** UAE-G364: Stop during the typing dots' minimum time, and two sends in one frame. */
const history: AssistantHistory = { signedIn: false, conversationId: null, messages: [], saved: true, retentionDays: 30 };

const answer: AssistantChatResponse = {
  conversationId: null,
  lang: "en",
  reply: { intent: "OTHER", text: "We deliver in 2 days.", cards: [], quickReplies: [], handoff: false },
};

function mount(send: (input: { message: string }) => Promise<AssistantChatResponse>) {
  render(
    <AssistantWidget
      zoneCode="UAE"
      locale="en"
      send={send as never}
      loadHistory={async () => history}
      clearHistory={async () => undefined}
    />,
  );
}

describe("AssistantWidget races (UAE-G364)", () => {
  it("Stop after the answer is in (the server saved it) shows the answer instead of dropping it", async () => {
    let resolve: (r: AssistantChatResponse) => void = () => undefined;
    const send = vi.fn(() => new Promise<AssistantChatResponse>((r) => (resolve = r)));
    mount(send);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /chat with our shopping assistant/i }));
    await user.type(await screen.findByLabelText("Your message"), "delivery?{enter}");
    // The answer arrives at once; the dots' minimum time is still running.
    await act(async () => resolve(answer));
    const stop = document.querySelector("[data-assistant-stop]") as HTMLElement | null;
    expect(stop).not.toBeNull();
    await user.click(stop!);
    expect(await screen.findByText("We deliver in 2 days.")).toBeInTheDocument();
    expect(screen.queryByText(/stopped/i)).toBeNull();
  });

  it("two sends in the same frame send one question", async () => {
    const send = vi.fn(async () => answer);
    mount(send);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /chat with our shopping assistant/i }));
    const input = await screen.findByLabelText("Your message");
    await user.type(input, "delivery?");
    const button = screen.getByRole("button", { name: "Send" });
    act(() => {
      fireEvent.click(button);
      fireEvent.click(button);
    });
    await waitFor(() => expect(screen.getByText("We deliver in 2 days.")).toBeInTheDocument());
    expect(send).toHaveBeenCalledTimes(1);
  });
});
