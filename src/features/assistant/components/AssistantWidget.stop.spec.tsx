import { describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApiClientError } from "@/lib/api/apiError";
import { AssistantWidget } from "./AssistantWidget";
import type { AssistantChatResponse, AssistantHistory } from "../types";

vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

/**
 * UAE-G240: "Stop" only hid the answer. The request went on, the server finished and saved the answer,
 * and a draft bubble (products already shown) stayed with its typing dots. A stream that broke after
 * its draft left the same stuck bubble.
 */

const history: AssistantHistory = { signedIn: false, conversationId: null, messages: [], saved: true, retentionDays: 30 };

const draft: AssistantChatResponse = {
  conversationId: null,
  lang: "en",
  reply: {
    intent: "PRODUCT_SEARCH",
    text: "Here is 1 option that matches.",
    cards: [
      {
        productId: "11111111-1111-4111-8111-111111111111",
        slug: "oud-malaki",
        name: "Oud Malaki",
        image: null,
        shortDescription: "A warm oud.",
        priceSummary: { price: 120, currencyCode: "AED" },
      },
    ],
    quickReplies: [],
    handoff: false,
  },
};

type SendInput = {
  signal?: AbortSignal;
  onDraft?: (d: AssistantChatResponse) => void;
  onText?: (s: string) => void;
};

function setup(behaviour: "hang" | "break") {
  let signal: AbortSignal | undefined;
  let write: (sentence: string) => void = () => undefined;
  let fail: (error: unknown) => void = () => undefined;
  const send = vi.fn(
    (input: SendInput) =>
      new Promise<AssistantChatResponse>((_resolve, reject) => {
        signal = input.signal;
        input.onDraft?.(draft);
        write = (sentence) => input.onText?.(sentence);
        fail = reject;
        // A real fetch rejects when its signal is aborted.
        input.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
        if (behaviour === "break") return;
      }),
  );
  render(
    <AssistantWidget
      zoneCode="UAE"
      locale="en"
      send={send as never}
      loadHistory={async () => history}
      clearHistory={async () => undefined}
    />,
  );
  return { send, user: userEvent.setup(), signal: () => signal, write: (s: string) => write(s), fail: (e: unknown) => fail(e) };
}

async function ask(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: /chat with our shopping assistant/i }));
  await user.type(await screen.findByLabelText("Your message"), "oud{enter}");
  await waitFor(() => expect(document.querySelector("[data-drafting]")).not.toBeNull());
}

describe("AssistantWidget: Stop and a broken stream (UAE-G240)", () => {
  it("Stop aborts the request and removes the unfinished answer; the shopper can ask again", async () => {
    const t = setup("hang");
    await ask(t.user);
    act(() => t.write("Oud Malaki is a warm, "));
    expect(t.signal()?.aborted).toBe(false);
    await t.user.click(document.querySelector("[data-assistant-stop]") as HTMLElement);
    expect(t.signal()?.aborted).toBe(true);
    await waitFor(() => expect(document.querySelector("[data-drafting]")).toBeNull());
    expect(screen.queryByText(/Oud Malaki is a warm,/)).toBeNull();
    expect(document.querySelector("[data-assistant-writing]")).toBeNull();
    // Not busy any more: the next question can be sent.
    await t.user.type(screen.getByLabelText("Your message"), "rose");
    expect(screen.getByRole("button", { name: "Send" })).toBeEnabled();
  });

  it("a stream that breaks after its draft leaves no stuck bubble, only the error", async () => {
    const t = setup("break");
    await ask(t.user);
    act(() => t.fail(new ApiClientError(500, { code: "INTERNAL_SERVER_ERROR", message: "" })));
    await waitFor(() => expect(document.querySelector("[data-drafting]")).toBeNull());
    expect(document.querySelector("[data-assistant-writing]")).toBeNull();
    expect(await screen.findByText(/something went wrong|try again/i)).toBeInTheDocument();
    await t.user.type(screen.getByLabelText("Your message"), "rose");
    expect(screen.getByRole("button", { name: "Send" })).toBeEnabled();
  });
});
