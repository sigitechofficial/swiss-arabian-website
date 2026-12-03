import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AssistantWidget } from "./AssistantWidget";
import { chatWordingLocale } from "../assistantCopy";
import type { AssistantChatResponse, AssistantHistory } from "../types";
import { ShopLocaleProvider } from "@/lib/i18n/ShopLocaleProvider";
import { loadMessages } from "@/lib/i18n/messages";
import type { ShopLocale } from "@/lib/i18n/locales";

vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("./ChatBag", () => ({ ChatBag: () => <div data-chat-bag /> }));

/** UAE-G170: the chat window's own wording follows the language the chat is held in. */

const reply = (lang: string, text: string): AssistantChatResponse => ({
  conversationId: null,
  lang,
  reply: {
    intent: "CONTACT",
    text,
    cards: [],
    quickReplies: [],
    handoff: false,
  },
});

async function setup(
  send: ReturnType<typeof vi.fn>,
  locale: ShopLocale = "en",
  history: AssistantHistory = {
    signedIn: false,
    conversationId: null,
    messages: [],
  },
) {
  render(
    <ShopLocaleProvider locale={locale} messages={await loadMessages(locale)}>
      <AssistantWidget
        zoneCode="UAE"
        locale={locale}
        send={send as never}
        loadHistory={async () => history}
        clearHistory={async () => undefined}
        addToBag={vi.fn(async () => true)}
        handoff={vi.fn(async () => ({ ticketNumber: "TKT-1" }))}
      />
    </ShopLocaleProvider>,
  );
  return userEvent.setup();
}

describe("chatWordingLocale", () => {
  it("the page's language before any answer, and when the chat is in it", () => {
    expect(chatWordingLocale(null, "en")).toBe("en");
    expect(chatWordingLocale("ar", "ar")).toBe("ar");
  });

  it("the chat's language when the website has its wording", () => {
    expect(chatWordingLocale("ar", "en")).toBe("ar");
    expect(chatWordingLocale("fr", "ar")).toBe("fr");
    expect(chatWordingLocale("en", "ar")).toBe("en");
  });

  it("English for a chat language the website has no wording for (Roman Urdu, a translated chat)", () => {
    expect(chatWordingLocale("ur", "ar")).toBe("en");
    expect(chatWordingLocale("de", "fr")).toBe("en");
  });
});

describe("AssistantWidget: wording in the chat's language", () => {
  it("an Arabic chat on the English site shows the window's own wording in Arabic", async () => {
    const send = vi.fn(async () => reply("ar", "أهلاً، كيف أساعدك؟"));
    const user = await setup(send);
    await user.click(
      screen.getByRole("button", { name: /chat with our shopping assistant/i }),
    );
    const panel = await screen.findByRole("dialog", {
      name: "Swiss Arabian AI Advisor",
    });
    expect(
      within(panel).getByText(/AI advisor\. It can make mistakes/),
    ).toBeInTheDocument();

    await user.type(within(panel).getByRole("textbox"), "مرحبا{Enter}");
    await within(panel).findByText("أهلاً، كيف أساعدك؟");

    await waitFor(() =>
      expect(
        within(panel).getByText(
          "مستشار بالذكاء الاصطناعي. قد يخطئ، لذا تحقق من التفاصيل المهمة.",
        ),
      ).toBeInTheDocument(),
    );
    expect(within(panel).getByRole("textbox")).toHaveAttribute(
      "placeholder",
      "اسأل عن عطر أو التوصيل أو طلبك",
    );
    expect(screen.queryByText(/AI advisor\. It can make mistakes/)).toBeNull();
  });

  it("a Roman Urdu chat on the Arabic site shows English wording", async () => {
    const send = vi.fn(async () =>
      reply("ur", "Ji, bataiye kis cheez ki talaash hai?"),
    );
    const user = await setup(send, "ar");
    await user.click(screen.getAllByRole("button")[0]!);
    const panel = await screen.findByRole("dialog");
    expect(
      within(panel).getByText(
        "مستشار بالذكاء الاصطناعي. قد يخطئ، لذا تحقق من التفاصيل المهمة.",
      ),
    ).toBeInTheDocument();

    await user.type(within(panel).getByRole("textbox"), "salam{Enter}");
    await within(panel).findByText("Ji, bataiye kis cheez ki talaash hai?");
    await waitFor(() =>
      expect(
        within(panel).getByText(/AI advisor\. It can make mistakes/),
      ).toBeInTheDocument(),
    );
  });

  it("a reopened chat shows its window in the chat's language", async () => {
    const send = vi.fn(async () => reply("ar", "x"));
    const user = await setup(send, "en", {
      signedIn: false,
      conversationId: "c1",
      messages: [
        { role: "user", text: "مرحبا", at: "2026-12-04T10:00:00Z" },
        { role: "assistant", text: "أهلاً بك", at: "2026-12-04T10:00:01Z" },
      ],
      lang: "ar",
    });
    await user.click(screen.getAllByRole("button")[0]!);
    const panel = await screen.findByRole("dialog");
    await within(panel).findByText("أهلاً بك");
    await waitFor(() =>
      expect(
        within(panel).getByText(
          "مستشار بالذكاء الاصطناعي. قد يخطئ، لذا تحقق من التفاصيل المهمة.",
        ),
      ).toBeInTheDocument(),
    );
  });
});
