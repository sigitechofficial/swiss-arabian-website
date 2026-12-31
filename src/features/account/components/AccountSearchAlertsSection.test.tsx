import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ listSearchWishes: vi.fn(), cancelSearchWish: vi.fn(), toast: vi.fn() }));
vi.mock("@/features/search/api/searchWishes.service", () => api);
vi.mock("@/components/ui/Toaster", () => ({ toast: api.toast }));
vi.mock("next/navigation", () => ({ usePathname: () => "/account/profile" }));

import { AccountSearchAlertsSection } from "./AccountSearchAlertsSection";

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AccountSearchAlertsSection />
    </QueryClientProvider>,
  );
const waiting = { id: "w1", askedAt: "2027-01-01T10:00:00.000Z", expiresAt: "2027-06-30T10:00:00.000Z", found: false };
const found = { ...waiting, id: "w2", askedAt: "2027-01-02T10:00:00.000Z", found: true };

describe("AccountSearchAlertsSection", () => {
  beforeEach(() => vi.resetAllMocks());

  it("lists each alert by its dates, a found one as found", async () => {
    api.listSearchWishes.mockResolvedValue({ items: [waiting, found] });
    show();
    expect(await screen.findByRole("heading", { name: "Search alerts" })).toBeInTheDocument();
    const [first, second] = screen.getAllByRole("listitem");
    expect(within(first).getByText("Searched on 1 January 2027")).toBeInTheDocument();
    expect(within(first).getByText("We look until 30 June 2027")).toBeInTheDocument();
    expect(within(second).getByText("Found, we will email you")).toBeInTheDocument();
    expect(within(second).queryByText(/We look until/)).toBeNull();
  });

  it("stops one alert, and the section goes with the last", async () => {
    api.listSearchWishes.mockResolvedValueOnce({ items: [waiting] }).mockResolvedValue({ items: [] });
    api.cancelSearchWish.mockResolvedValue({ ok: true });
    const { container } = show();
    fireEvent.click(await screen.findByRole("button", { name: "Stop the search alert of 1 January 2027" }));
    await waitFor(() => expect(container).toBeEmptyDOMElement());
    expect(api.cancelSearchWish).toHaveBeenCalledWith("w1");
    expect(api.toast).toHaveBeenCalledWith("Search alert stopped.", "success");
  });

  it("says so when an alert could not be stopped", async () => {
    api.listSearchWishes.mockResolvedValue({ items: [waiting] });
    api.cancelSearchWish.mockResolvedValue({ ok: false });
    show();
    fireEvent.click(await screen.findByRole("button", { name: /^Stop/ }));
    await waitFor(() => expect(api.toast).toHaveBeenCalledWith("We could not update this alert. Try again.", "error"));
    expect(screen.getByRole("listitem")).toBeInTheDocument();
  });

  it("shows no section without alerts", async () => {
    api.listSearchWishes.mockResolvedValue({ items: [] });
    const { container } = show();
    await waitFor(() => expect(api.listSearchWishes).toHaveBeenCalled());
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();
  });
});
