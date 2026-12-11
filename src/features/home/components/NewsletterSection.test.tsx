import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/storefront/context", () => ({
  resolveStorefrontContext: () => ({ zoneCode: "UAE", languageCode: "en" }),
}));

import { NewsletterSection } from "./NewsletterSection";

/** The backend's answer to the sign-up, through the real API client. */
function backendAnswers(status: number, body: unknown) {
  const fetchMock = vi.fn(
    async () => new Response(JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

/** UAE-G356: the form is back and only says "signed up" when the backend said so. */
describe("NewsletterSection", () => {
  afterEach(() => vi.unstubAllGlobals());

  async function signUp() {
    render(<NewsletterSection />);
    const user = userEvent.setup();
    await user.type(
      screen.getByRole("textbox", { name: "Email address" }),
      "you@email.com",
    );
    await user.click(screen.getByRole("button", { name: "Sign up" }));
  }

  it("shows the consent line and sends it with the sign-up", async () => {
    const fetchMock = backendAnswers(200, {
      success: true,
      data: { outcome: "SUBSCRIBED" },
    });
    await signUp();
    expect(
      screen.queryByText(/you agree to receive news and offers by email/),
    ).toBeNull();
    expect((await screen.findByRole("status")).textContent).toBe(
      "Thanks — we'll be in touch.",
    );
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toMatch(/\/storefront\/newsletter\/subscribe$/);
    expect(JSON.parse(String(init.body))).toMatchObject({
      email: "you@email.com",
      zoneCode: "UAE",
      source: "home",
      consentText: expect.stringContaining(
        "you agree to receive news and offers by email",
      ),
    });
  });

  it("shows the consent line next to the form", () => {
    render(<NewsletterSection />);
    expect(
      screen.getByText(/you agree to receive news and offers by email/),
    ).toBeTruthy();
  });

  it("asks a double opt-in shopper to open the email", async () => {
    backendAnswers(200, {
      success: true,
      data: { outcome: "CONFIRMATION_SENT" },
    });
    await signUp();
    expect((await screen.findByRole("status")).textContent).toMatch(
      /Open the link in it to confirm/,
    );
  });

  it("says the confirmation email could not be sent, and keeps the form", async () => {
    backendAnswers(503, {
      success: false,
      error: {
        code: "EXTERNAL_PROVIDER_UNAVAILABLE",
        message: "We could not send the confirmation email right now.",
      },
    });
    await signUp();
    expect((await screen.findByRole("alert")).textContent).toMatch(
      /couldn't send the confirmation email/,
    );
    // No success message (the button's own busy status is empty once the request has ended).
    for (const status of screen.queryAllByRole("status")) expect(status.textContent).toBe("");
    expect(screen.getByRole("button", { name: "Sign up" })).toBeTruthy();
  });
});
