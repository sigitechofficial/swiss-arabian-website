import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

let search = "token=wish-1.sig";
const apiPost = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/search-alerts/stop",
  useSearchParams: () => new URLSearchParams(search),
}));
vi.mock("@/lib/api/apiClient", () => ({ apiPost: (...args: unknown[]) => apiPost(...args) }));

import { StopSearchAlertView } from "./StopSearchAlertView";

describe("StopSearchAlertView", () => {
  beforeEach(() => {
    search = "token=wish-1.sig";
    apiPost.mockReset();
  });

  it("does nothing until the shopper confirms (mail scanners prefetch links)", () => {
    render(<StopSearchAlertView />);
    expect(screen.getByRole("button", { name: "Stop this alert" })).toBeTruthy();
    expect(apiPost).not.toHaveBeenCalled();
  });

  it("sends the token and confirms", async () => {
    apiPost.mockResolvedValue({ ok: true });
    render(<StopSearchAlertView />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Stop this alert" }));
    expect(apiPost).toHaveBeenCalledWith("/storefront/search/wishes/stop", { token: "wish-1.sig" });
    expect(await screen.findByRole("status")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Stop this alert" })).toBeNull();
  });

  it("says so when the link is not valid", async () => {
    apiPost.mockResolvedValue({ ok: false });
    render(<StopSearchAlertView />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Stop this alert" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
  });

  it("says so when the request fails, and when there is no token at all", async () => {
    apiPost.mockRejectedValue(new Error("network"));
    const { unmount } = render(<StopSearchAlertView />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Stop this alert" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    unmount();

    search = "";
    render(<StopSearchAlertView />);
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Stop this alert" })).toBeNull();
  });
});
