import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/login",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/providers/MarketProvider", () => ({ useMarket: () => ({ marketId: "UAE", catalogContext: { countryCode: "AE" } }) }));
vi.mock("../api/auth.service", async (orig) => ({
  ...(await orig<typeof import("../api/auth.service")>()),
  // The backend's answer for an unknown account or a wrong password (never says which).
  loginCustomer: vi.fn().mockRejectedValue(
    new ApiClientError(401, { code: "SIGN_IN_INVALID_CREDENTIALS", message: "Invalid credentials" }),
  ),
}));

import { LoginPageView } from "./LoginPageView";

describe("a wrong password on sign-in (C75)", () => {
  it("keeps a plain sentence on the page, under the password, until the next try", async () => {
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LoginPageView />
      </QueryClientProvider>,
    );
    await user.type(screen.getAllByRole("textbox")[0], "nobody@example.test");
    await user.type(document.querySelector('input[type="password"]')!, "Wrong-pass-123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByText(/don’t match\. Check them and try again, or reset your password/)).toBeInTheDocument();
    expect(screen.queryByText("Invalid credentials")).toBeNull();
  });
});
