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

  it("welcomes the shopper to The List and points to the new launches (owner 2026-12-21)", async () => {
    apiPost.mockResolvedValue({ ok: true });
    render(<NewsletterLinkView kind="confirm" />);
    expect(screen.getByText("First word on new launches")).toBeTruthy();
    await userEvent.setup().click(screen.getByRole("button", { name: "Confirm my sign-up" }));
    expect(await screen.findByRole("heading", { name: "Welcome to The List" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Shop new launches/ }).getAttribute("href")).toMatch(/\/collections\/new-launches$/);
  });

  it("a confirm link that does not work asks for the address and sends a new one", async () => {
    apiPost.mockResolvedValueOnce({ ok: false }).mockResolvedValueOnce({ outcome: "CONFIRMATION_SENT" });
    render(<NewsletterLinkView kind="confirm" />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Confirm my sign-up" }));
    await user.type(await screen.findByRole("textbox", { name: "Email address" }), "shopper@example.com");
    await user.click(screen.getByRole("button", { name: "Send me a new link" }));
    expect(apiPost).toHaveBeenLastCalledWith(
      "/storefront/newsletter/subscribe",
      expect.objectContaining({ email: "shopper@example.com", source: "confirm-page" }),
      expect.anything(),
    );
    expect((await screen.findByRole("status")).textContent).toMatch(/sent you an email/);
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
