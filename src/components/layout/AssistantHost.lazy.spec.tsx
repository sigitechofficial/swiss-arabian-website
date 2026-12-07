import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

/** UAE-G377: the chat window's code is downloaded only where the assistant is on. */
const loaded = vi.hoisted(() => ({ widget: 0, enabled: false }));

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useLocaleConfig: () => ({}) }));
vi.mock("@/lib/i18n/localePath", () => ({ localeFromPathname: () => "en" }));
vi.mock("@/stores/useUiStore", () => ({
  useUiStore: (select: (s: unknown) => unknown) => select({ catalogContext: { zoneCode: "UAE" } }),
}));
vi.mock("@/features/assistant/api/assistant.service", () => ({ fetchAssistantEnabled: async () => loaded.enabled }));
vi.mock("@/features/navigation", () => ({ useNavigation: () => ({ chromeItems: [] }), chromeNavLinks: () => [] }));
vi.mock("@/lib/auth/token", () => ({ getAccessToken: () => null, subscribeSession: () => () => undefined }));
vi.mock("@/features/assistant/components/AssistantWidget", () => {
  loaded.widget += 1;
  return { AssistantWidget: () => <p>chat window</p> };
});

import { AssistantHost } from "./AssistantHost";

describe("AssistantHost loads the chat window on demand (UAE-G377)", () => {
  it("does not load the window's code where the assistant is off", async () => {
    loaded.enabled = false;
    render(<AssistantHost />);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(loaded.widget).toBe(0);
    expect(screen.queryByText("chat window")).toBeNull();
  });

  it("loads and shows it where the assistant is on", async () => {
    loaded.enabled = true;
    render(<AssistantHost />);
    expect(await screen.findByText("chat window")).toBeInTheDocument();
    await waitFor(() => expect(loaded.widget).toBe(1));
  });
});
