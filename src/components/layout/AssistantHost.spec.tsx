import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/useAuthStore";

let pathname = "/";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({
  useLocaleConfig: () => ({}),
  useShopTranslator: () => (key: string) => key,
}));
vi.mock("@/lib/i18n/localePath", () => ({ localeFromPathname: () => "en" }));
vi.mock("@/stores/useUiStore", () => ({
  useUiStore: (select: (s: unknown) => unknown) => select({ catalogContext: { zoneCode: "UAE" } }),
}));
vi.mock("@/features/assistant/api/assistant.service", () => ({ fetchAssistantEnabled: async () => true }));
// The shop's menu (for the welcome's category tiles) is loaded by the site's data layer, not here.
vi.mock("@/features/navigation", () => ({ useNavigation: () => ({ chromeItems: [] }), chromeNavLinks: () => [] }));

let token: string | null = "t1";
const sessionListeners = new Set<() => void>();
vi.mock("@/lib/auth/token", () => ({
  getAccessToken: () => token,
  subscribeSession: (listener: () => void) => {
    sessionListeners.add(listener);
    return () => sessionListeners.delete(listener);
  },
}));

// A stand-in for the chat window that remembers what was typed into it, like the real one remembers its messages.
vi.mock("@/features/assistant/components/AssistantWidget", () => ({
  AssistantWidget: () => {
    const [text, setText] = useState("");
    return (
      <div>
        <input aria-label="chat" value={text} onChange={(e) => setText(e.target.value)} />
      </div>
    );
  },
}));

import { AssistantHost } from "./AssistantHost";

const signIn = (id: string) =>
  act(() => {
    useAuthStore.setState({ user: { id, email: `${id}@example.test` }, isAuthenticated: true, bootstrapped: true });
  });

describe("AssistantHost: the chat belongs to whoever is signed in", () => {
  beforeEach(() => {
    token = "t1";
    pathname = "/";
    useAuthStore.setState({ user: null, isAuthenticated: false, bootstrapped: false });
  });

  it.each([
    "/login",
    "/ar/login",
    "/register",
    "/en/register",
    "/verify",
    "/en/verify",
    "/forgot-password",
    "/reset-password",
    "/checkout",
    "/en/checkout/payment",
  ])("does not show the chat on %s", async (path) => {
    pathname = path;
    render(<AssistantHost />);
    // Give the "is it switched on" lookup time to answer: the chat still must not appear.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByLabelText("chat")).toBeNull();
    expect(screen.queryByRole("button", { name: "assistant.open" })).toBeNull();
  });

  it.each(["/", "/en", "/account", "/en/account/orders", "/pages/exchange-and-return-policy", "/en/products/oud"])(
    "shows the chat on %s",
    async (path) => {
      pathname = path;
      render(<AssistantHost />);
      await openChat();
      expect(await screen.findByLabelText("chat")).toBeInTheDocument();
    },
  );

  /** The page shows the launcher; the chat window is there once the shopper opens it (UAE-G377). */
  const openChat = async () => userEvent.click(await screen.findByRole("button", { name: "assistant.open" }));

  const typeInChat = async (text: string) => {
    await openChat();
    const input = await screen.findByLabelText("chat");
    await userEvent.type(input, text);
    expect(input).toHaveValue(text);
  };

  it("starts the chat from nothing when the customer signs out", async () => {
    signIn("c1");
    render(<AssistantHost />);
    await typeInChat("my order is UAE-123");
    act(() => useAuthStore.getState().reset());
    await waitFor(() => expect(screen.getByLabelText("chat")).toHaveValue(""));
  });

  it("starts the chat from nothing when a different customer signs in", async () => {
    signIn("c1");
    render(<AssistantHost />);
    await typeInChat("private");
    signIn("c2");
    await waitFor(() => expect(screen.getByLabelText("chat")).toHaveValue(""));
  });

  it("keeps the chat while nothing about the sign-in changes", async () => {
    signIn("c1");
    render(<AssistantHost />);
    await typeInChat("hello");
    signIn("c1");
    expect(screen.getByLabelText("chat")).toHaveValue("hello");
  });

  it("starts again when another tab signs out", async () => {
    signIn("c1");
    render(<AssistantHost />);
    await typeInChat("private");
    // The other tab's sign-out arrives on the session channel (the token is in memory, UAE-G369).
    token = null;
    act(() => {
      for (const listener of sessionListeners) listener();
    });
    await waitFor(() => expect(screen.getByLabelText("chat")).toHaveValue(""));
  });
});
