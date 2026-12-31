import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnchorHTMLAttributes } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SapilSearchWish } from "@/brands/sapil/components/catalog/SapilSearchWish";
import { useAuthStore } from "@/stores/useAuthStore";
import { SearchWishBlock } from "./SearchWishBlock";

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn(), toast: vi.fn(), push: vi.fn() }));
const market = vi.hoisted(() => ({ zoneCode: "UAE", salesChannelCode: "WEB" }));
vi.mock("@/lib/api/apiClient", () => ({ apiGet: api.get, apiPost: api.post, apiPut: api.put, apiDelete: vi.fn(), apiPatch: vi.fn() }));
vi.mock("@/features/markets/hooks/useSelectedCatalogMarket", () => ({ useSelectedCatalogMarket: () => market }));
vi.mock("@/components/ui/Toaster", () => ({ toast: api.toast }));
vi.mock("next/navigation", () => ({ usePathname: () => "/search", useRouter: () => ({ push: api.push }) }));
vi.mock("@/lib/i18n/LocaleLink", () => ({ LocaleLink: (props: AnchorHTMLAttributes<HTMLAnchorElement>) => <a {...props} /> }));

const BUTTON = "Tell me when you have it";
const SAVED = "We will email you when we have it.";
const WORDS = "unicorn oud";
const onHasResults = vi.fn();

const answers = (...statuses: string[]) => statuses.forEach((status) => api.post.mockResolvedValueOnce({ status }));

function session(signedIn: boolean) {
  useAuthStore.setState({ bootstrapped: true, isAuthenticated: signedIn });
}

describe.each([
  ["Swiss Arabian", SearchWishBlock],
  ["Sapil", SapilSearchWish],
])("Tell me when you have it: %s", (_brand, Block) => {
  const show = () =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <Block words={WORDS} onHasResults={onHasResults} />
      </QueryClientProvider>,
    );
  const press = async (name: string) => userEvent.setup().click(await screen.findByRole("button", { name }));

  beforeEach(() => {
    vi.resetAllMocks();
    api.get.mockResolvedValue({ offered: true });
    window.history.replaceState(null, "", "/search?q=unicorn+oud");
    session(true);
  });

  it("shows nothing where the market does not offer it, or when asking fails", async () => {
    api.get.mockResolvedValueOnce({ offered: false });
    const { container, unmount } = show();
    await waitFor(() => expect(api.get).toHaveBeenCalledTimes(1));
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();
    unmount();

    api.get.mockRejectedValueOnce(new Error("down"));
    const second = show();
    await waitFor(() => expect(api.get).toHaveBeenCalledTimes(2));
    await act(async () => {});
    expect(second.container).toBeEmptyDOMElement();
    expect(api.toast).not.toHaveBeenCalled();
  });

  it("asks for the shopper's market, without the typed words", async () => {
    show();
    await screen.findByRole("button", { name: BUTTON });
    const path = String(api.get.mock.calls[0][0]);
    expect(path).toMatch(/^\/storefront\/search\/wishes\/offered\?.*zoneCode=UAE/);
    expect(path).not.toContain("unicorn");
  });

  it("sends a guest to sign in and back to this search", async () => {
    session(false);
    show();
    await userEvent.setup().click(await screen.findByRole("link", { name: BUTTON }));
    expect(api.push).toHaveBeenCalledWith(`/login?returnTo=${encodeURIComponent("/search?q=unicorn+oud")}`);
    expect(api.post).not.toHaveBeenCalled();
  });

  it("saves the wish once, says so and keeps the focus on the line", async () => {
    let answer: (value: { status: string }) => void = () => {};
    api.post.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    show();
    const button = await screen.findByRole("button", { name: BUTTON });
    await userEvent.setup().dblClick(button);
    await waitFor(() => expect(button).toHaveAttribute("aria-disabled", "true"));
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post.mock.calls[0][0]).toMatch(/^\/storefront\/search\/wishes(\?|$)/);
    expect(api.post.mock.calls[0][0]).not.toContain("unicorn");
    expect(api.post.mock.calls[0][1]).toEqual({ words: WORDS });
    await act(async () => answer({ status: "SAVED" }));
    const line = await screen.findByText(SAVED);
    expect(line).toHaveAttribute("aria-live", "polite");
    expect(line).toHaveFocus();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("asks for the marketing yes first, saves it as the account's email choice, then the wish", async () => {
    answers("CONSENT_NEEDED", "SAVED");
    api.put.mockResolvedValue({ channels: [] });
    show();
    await press(BUTTON);
    expect(await screen.findByText(/yes to marketing emails from .+ stop at any time/)).toHaveFocus();
    expect(api.put).not.toHaveBeenCalled();
    await press("Yes, email me");
    expect(await screen.findByText(SAVED)).toHaveFocus();
    expect(api.put).toHaveBeenCalledExactlyOnceWith("/storefront/customer/communication-preferences", {
      channel: "EMAIL",
      subscribed: true,
    });
    expect(api.post).toHaveBeenCalledTimes(2);
  });

  it("changes nothing on No, thanks", async () => {
    answers("CONSENT_NEEDED");
    show();
    await press(BUTTON);
    await press("No, thanks");
    expect(await screen.findByRole("button", { name: BUTTON })).toBeInTheDocument();
    expect(api.put).not.toHaveBeenCalled();
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it("does not send the wish when the yes could not be saved, and lets the shopper try again", async () => {
    answers("CONSENT_NEEDED");
    api.put.mockRejectedValueOnce(new Error("down"));
    show();
    await press(BUTTON);
    await press("Yes, email me");
    await waitFor(() => expect(api.toast).toHaveBeenCalledWith(expect.any(String), "error"));
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Yes, email me" })).toHaveAttribute("aria-disabled", "false");
  });

  it("searches again when the shop has it by now", async () => {
    answers("HAS_RESULTS");
    show();
    await press(BUTTON);
    await waitFor(() => expect(onHasResults).toHaveBeenCalledTimes(1));
    expect(api.toast).not.toHaveBeenCalled();
  });

  it("says calmly that it cannot be saved now, never the words", async () => {
    answers("NOT_AVAILABLE");
    api.post.mockRejectedValueOnce(new Error(`bad words: ${WORDS}`));
    show();
    await press(BUTTON);
    await waitFor(() => expect(api.toast).toHaveBeenCalledTimes(1));
    await press(BUTTON);
    await waitFor(() => expect(api.toast).toHaveBeenCalledTimes(2));
    for (const call of api.toast.mock.calls) {
      expect(call).toEqual(["We could not save this now. Please try again later.", "error"]);
    }
  });
});
