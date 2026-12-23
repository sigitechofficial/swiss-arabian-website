import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NewsletterResult } from "./NewsletterResult";

const useFailureToast = vi.hoisted(() => vi.fn());
vi.mock("@/components/ui/Toaster", async (orig) => ({
  ...(await orig<typeof import("@/components/ui/Toaster")>()),
  useFailureToast,
}));

/** Owner, 2026-12-21: one small footer line was the only answer, so it was unclear what happened. */
describe("NewsletterResult", () => {
  afterEach(() => {
    cleanup();
    useFailureToast.mockClear();
  });

  it("opens a popup with the address when the confirmation email was sent", () => {
    render(<NewsletterResult outcome="CONFIRMATION_SENT" email="a@example.com" failureText={null} />);
    expect(screen.getByRole("dialog", { name: "Check your inbox" })).toBeTruthy();
    expect(screen.getByText(/a@example\.com/)).toBeTruthy();
  });

  it("says so when the shopper is on the list straight away", () => {
    render(<NewsletterResult outcome="SUBSCRIBED" email="a@example.com" failureText={null} />);
    expect(screen.getByRole("dialog", { name: "You’re on the list" })).toBeTruthy();
  });

  it("shows nothing before a sign-up, and a failure as the site's failure message", () => {
    render(<NewsletterResult outcome={null} email="" failureText="We couldn't sign you up just now. Please try again." />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(useFailureToast).toHaveBeenCalledWith("We couldn't sign you up just now. Please try again.", { inline: true });
  });
});
