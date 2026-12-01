import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError, CLIENT_ERROR_CODES } from "@/lib/api/apiError";
import { useAuthStore } from "@/stores/useAuthStore";
import { confirmTestMarket, resetTestMarket, testSubscriptionSettings } from "@/features/subscriptions/testing/subscriptionMarket";
import { AccountTabNav } from "./AccountTabNav";

const apiGet = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: vi.fn(),
  apiPut: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/account/addresses",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

vi.mock("@/features/employeeBenefits/hooks/useEmployeeBenefitsAccount", () => ({
  useEmployeeBenefitsAccount: () => ({ isEmployee: false }),
}));

/** Answers per path: the subscription settings and the customer's subscriptions. */
function answer(settings: () => Promise<unknown>, mine: unknown[] = []) {
  apiGet.mockImplementation((path: string) => {
    if (path.startsWith("/storefront/subscription-settings")) return settings();
    if (path.startsWith("/storefront/subscriptions")) return Promise.resolve({ items: mine });
    return Promise.reject(new Error(`unexpected ${path}`));
  });
}

function renderNav() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AccountTabNav />
    </QueryClientProvider>,
  );
}

describe("account menu: Subscriptions (U108)", () => {
  beforeEach(() => {
    apiGet.mockReset();
    confirmTestMarket();
    useAuthStore.setState({ user: { id: "customer-1", email: "member@example.com" } as never, isAuthenticated: true, bootstrapped: true });
  });
  afterEach(() => {
    cleanup();
    resetTestMarket();
    useAuthStore.getState().reset();
  });

  it("stays when the shop briefly can't be reached (it used to vanish until a reload)", async () => {
    answer(() => Promise.reject(new ApiClientError(503, { code: CLIENT_ERROR_CODES.unreachable })));
    renderNav();
    expect(await screen.findByRole("link", { name: "Subscriptions" })).toHaveAttribute("href", expect.stringContaining("/account/subscription"));
  });

  it("shows while the market sells subscriptions", async () => {
    answer(() => Promise.resolve(testSubscriptionSettings()));
    renderNav();
    expect(await screen.findByRole("link", { name: "Subscriptions" })).toBeInTheDocument();
  });

  it("hides when the market doesn't sell them and the customer has none", async () => {
    answer(() => Promise.resolve(testSubscriptionSettings({ enabled: false })), []);
    renderNav();
    // Its own subscriptions were looked up (none), then the entry stays hidden.
    await waitFor(() => expect(apiGet.mock.calls.some(([path]) => String(path).startsWith("/storefront/subscriptions"))).toBe(true));
    expect(screen.queryByRole("link", { name: "Subscriptions" })).not.toBeInTheDocument();
  });
});
