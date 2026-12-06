import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

let search = "token=abc";
const apiPost = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/newsletter/confirm",
  useSearchParams: () => new URLSearchParams(search),
}));
vi.mock("@/lib/api/apiClient", () => ({
  apiPost: (...args: unknown[]) => apiPost(...args),
}));

import { NewsletterLinkView } from "./NewsletterLinkView";

/** The newsletter email's links (UAE-G356): nothing happens until the shopper presses the button. */
describe("NewsletterLinkView", () => {
  beforeEach(() => {
    search = "token=abc";
    apiPost.mockReset();
  });

  it("does not confirm on page load (mail scanners open links)", () => {
    render(<NewsletterLinkView kind="confirm" />);
    expect(
      screen.getByRole("button", { name: "Confirm my sign-up" }),
    ).toBeTruthy();
    expect(apiPost).not.toHaveBeenCalled();
  });

  it("confirms with the token", async () => {
    apiPost.mockResolvedValue({ ok: true });
    render(<NewsletterLinkView kind="confirm" />);
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Confirm my sign-up" }));
    expect(apiPost).toHaveBeenCalledWith(
      "/storefront/newsletter/confirm",
      { token: "abc" },
      { skipAuth: true },
    );
    expect((await screen.findByRole("status")).textContent).toBe(
      "You're signed up. Thank you!",
    );
  });

  it("says an expired link has expired", async () => {
    apiPost.mockResolvedValue({ ok: false, reason: "EXPIRED" });
    render(<NewsletterLinkView kind="confirm" />);
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Confirm my sign-up" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/expired/);
  });

  it("unsubscribes, and an error on our side lets the shopper try again", async () => {
    apiPost
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ ok: true });
    render(<NewsletterLinkView kind="unsubscribe" />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Unsubscribe" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(
      /Please try again/,
    );
    await user.click(screen.getByRole("button", { name: "Unsubscribe" }));
    expect(apiPost).toHaveBeenLastCalledWith(
      "/storefront/newsletter/unsubscribe",
      { token: "abc" },
      { skipAuth: true },
    );
    expect((await screen.findByRole("status")).textContent).toMatch(
      /no more newsletter emails/,
    );
  });

  it("a link without a token is not valid", () => {
    search = "";
    render(<NewsletterLinkView kind="unsubscribe" />);
    expect(screen.getByRole("alert").textContent).toBe(
      "This link is not valid.",
    );
    expect(screen.queryByRole("button")).toBeNull();
  });
});
