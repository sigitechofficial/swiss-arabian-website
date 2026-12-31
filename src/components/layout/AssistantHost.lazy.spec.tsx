import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ASSISTANT_OPEN_EVENT } from "@/features/onsite/types";

/**
 * UAE-G377: the chat window's code (about 6,000 lines) was downloaded on every page of a market with
 * the assistant on, opened or not. Now a page has only the launcher; the window's code loads when
 * the shopper opens the chat (or points at the launcher, a moment early), and opens at once.
 */
const loaded = vi.hoisted(() => ({ widget: 0, enabled: false as boolean | null, props: [] as Array<Record<string, unknown>> }));

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({
  useLocaleConfig: () => ({}),
  useShopTranslator: () => (key: string) => key,
}));
vi.mock("@/lib/i18n/localePath", () => ({ localeFromPathname: () => "en" }));
vi.mock("@/stores/useUiStore", () => ({
  useUiStore: (select: (s: unknown) => unknown) => select({ catalogContext: { zoneCode: "UAE" } }),
}));
vi.mock("@/features/assistant/api/assistant.service", () => ({ fetchAssistantEnabled: async () => loaded.enabled }));
vi.mock("@/features/navigation", () => ({ useNavigation: () => ({ chromeItems: [] }), chromeNavLinks: () => [] }));
vi.mock("@/lib/auth/token", () => ({ getAccessToken: () => null, subscribeSession: () => () => undefined }));
const widgetModule = vi.hoisted(() => () => {
  loaded.widget += 1;
  return {
    AssistantWidget: (props: Record<string, unknown>) => {
      loaded.props.push(props);
      return <p>chat window</p>;
    },
  };
});
vi.mock("@/features/assistant/components/AssistantWidget", () => widgetModule());

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

/** A fresh copy of the host, so each case starts with the window's code not yet loaded. */
async function freshHost() {
  vi.resetModules();
  // A new stand-in each time, so its loading is counted again.
  vi.doMock("@/features/assistant/components/AssistantWidget", () => widgetModule());
  loaded.widget = 0;
  loaded.props = [];
  return (await import("./AssistantHost")).AssistantHost;
}

describe("AssistantHost loads the chat window on demand (UAE-G377)", () => {
  it("asks again when the first question failed: the chat button is not lost for the visit", async () => {
    loaded.enabled = null;
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const Host = await freshHost();
      render(<Host />);
      await settle();
      expect(screen.queryByRole("button", { name: "assistant.open" })).toBeNull();
      loaded.enabled = true;
      await act(async () => vi.advanceTimersByTimeAsync(5_000));
      expect(await screen.findByRole("button", { name: "assistant.open" })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not load the window's code where the assistant is off", async () => {
    loaded.enabled = false;
    const Host = await freshHost();
    render(<Host />);
    await settle();
    expect(loaded.widget).toBe(0);
    expect(screen.queryByRole("button", { name: "assistant.open" })).toBeNull();
  });

  it("where the assistant is on, a page shows the launcher only; opening it loads the window, open", async () => {
    loaded.enabled = true;
    const Host = await freshHost();
    render(<Host />);
    const launcher = await screen.findByRole("button", { name: "assistant.open" });
    expect(launcher).toHaveTextContent("assistant.launcherLabel");
    await settle();
    expect(loaded.widget).toBe(0);
    expect(screen.queryByText("chat window")).toBeNull();

    await userEvent.click(launcher);
    expect(await screen.findByText("chat window")).toBeInTheDocument();
    expect(loaded.widget).toBe(1);
    expect(loaded.props.at(-1)).toMatchObject({ openOnStart: true });
  });

  it("a pop-up's 'chat with us' loads the window and opens it", async () => {
    loaded.enabled = true;
    const Host = await freshHost();
    render(<Host />);
    await screen.findAllByRole("button", { name: "assistant.open" });
    act(() => {
      window.dispatchEvent(new CustomEvent(ASSISTANT_OPEN_EVENT));
    });
    expect(await screen.findByText("chat window")).toBeInTheDocument();
    expect(loaded.props.at(-1)).toMatchObject({ openOnStart: true });
  });

  it("pointing at the launcher starts the download before the click", async () => {
    loaded.enabled = true;
    const Host = await freshHost();
    render(<Host />);
    const [launcher] = await screen.findAllByRole("button", { name: "assistant.open" });
    await userEvent.hover(launcher);
    await waitFor(() => expect(loaded.widget).toBe(1));
    expect(screen.queryByText("chat window")).toBeNull();
  });

  it("a pop-up's 'chat with us' opens the window again after the shopper closed it (UAE-G248)", async () => {
    loaded.enabled = true;
    const Host = await freshHost();
    render(<Host />);
    await screen.findAllByRole("button", { name: "assistant.open" });
    act(() => {
      window.dispatchEvent(new CustomEvent(ASSISTANT_OPEN_EVENT));
    });
    await screen.findByText("chat window");
    const first = loaded.props.at(-1)?.openAsks as number;
    // The window is on the page (opened, maybe closed since): the next ask reaches it.
    act(() => {
      window.dispatchEvent(new CustomEvent(ASSISTANT_OPEN_EVENT));
    });
    await waitFor(() => expect(loaded.props.at(-1)?.openAsks).toBe(first + 1));
  });

  it("a guest's chat key is dropped when someone signs in or out (UAE-G248)", async () => {
    loaded.enabled = true;
    window.localStorage.setItem("sa-assistant-guest", "guest-123");
    const Host = await freshHost();
    // The store the fresh host reads.
    const { useAuthStore } = await import("@/stores/useAuthStore");
    useAuthStore.setState({ bootstrapped: true, user: null });
    render(<Host />);
    await screen.findAllByRole("button", { name: "assistant.open" });
    // The page's first known shopper keeps their key.
    expect(window.localStorage.getItem("sa-assistant-guest")).toBe("guest-123");
    act(() => {
      useAuthStore.setState({ user: { id: "customer-1" } as never });
    });
    await waitFor(() => expect(window.localStorage.getItem("sa-assistant-guest")).toBeNull());
  });
});
