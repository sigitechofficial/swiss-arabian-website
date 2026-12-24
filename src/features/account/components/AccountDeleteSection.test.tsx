import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";

const api = vi.hoisted(() => ({
  getAccountDeletionCheck: vi.fn(),
  deleteMyAccount: vi.fn(),
}));
vi.mock("../api/customerAccount.service", () => api);
vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string, values?: Record<string, unknown>) =>
    values && "count" in values ? `${key}:${values.count}` : key,
}));
const toast = vi.hoisted(() => vi.fn());
vi.mock("@/components/ui/Toaster", () => ({ toast }));
const logout = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock("@/features/auth/lib/performLogout", () => ({ performLogout: logout }));
const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("@/lib/i18n/useLocaleRouter", () => ({ useLocaleRouter: () => router }));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children, onClick, className }: { href: string; children: ReactNode; onClick?: () => void; className?: string }) => (
    <a href={href} onClick={onClick} className={className}>
      {children}
    </a>
  ),
}));

import { AccountDeleteSection } from "./AccountDeleteSection";

function wrap(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

async function openDialog() {
  render(wrap(<AccountDeleteSection />));
  fireEvent.click(screen.getByRole("button", { name: "account.delete" }));
  return screen.findByRole("dialog");
}

describe("AccountDeleteSection (My Account -> Delete account)", () => {
  beforeEach(() => {
    api.getAccountDeletionCheck.mockReset();
    api.deleteMyAccount.mockReset();
    toast.mockReset();
    logout.mockClear();
    router.replace.mockReset();
  });

  it("lists what is still open, with where to finish it, and offers no delete button", async () => {
    api.getAccountDeletionCheck.mockResolvedValue({
      canDelete: false,
      blockers: [
        { kind: "orders", count: 2 },
        { kind: "subscriptions", count: 1 },
      ],
    });
    await openDialog();
    expect(await screen.findByText("account.deleteBlocked.orders:2")).toBeInTheDocument();
    expect(screen.getByText("account.deleteBlocked.subscriptions:1")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "account.deleteBlockedTitle" })).toBeInTheDocument();
    const links = screen.getAllByRole("link", { name: "account.deleteBlockedView" });
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/account/orders", "/account/subscription"]);
    expect(screen.queryByRole("button", { name: "account.deleteConfirm" })).toBeNull();
  });

  it("says what store credit is lost before the shopper confirms, and still lets them delete", async () => {
    api.getAccountDeletionCheck.mockResolvedValue({
      canDelete: true,
      blockers: [],
      storeCredit: [{ balance: "80.00", currencyCode: "AED" }],
    });
    await openDialog();
    expect(await screen.findByText("account.deleteStoreCredit")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "account.deleteConfirm" })).toBeInTheDocument();
  });

  it("deletes only after the word is typed, then signs out and goes home", async () => {
    api.getAccountDeletionCheck.mockResolvedValue({ canDelete: true, blockers: [] });
    api.deleteMyAccount.mockResolvedValue({ deleted: true, anonymizedAt: "2026-12-21T10:00:00.000Z" });
    await openDialog();
    const confirm = await screen.findByRole("button", { name: "account.deleteConfirm" });
    expect(screen.getByText("account.deleteWhatOrders")).toBeInTheDocument();
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByLabelText("account.deleteTypeLabel"), { target: { value: "nope" } });
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByLabelText("account.deleteTypeLabel"), { target: { value: " account.deleteword " } });
    expect(confirm).toBeEnabled();
    fireEvent.click(confirm);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
    expect(api.deleteMyAccount).toHaveBeenCalledTimes(1);
    expect(logout).toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith("account.deleteDone", "success");
  });

  it("shows what opened meanwhile when the server refuses", async () => {
    api.getAccountDeletionCheck
      .mockResolvedValueOnce({ canDelete: true, blockers: [] })
      .mockResolvedValueOnce({ canDelete: false, blockers: [{ kind: "returns", count: 1 }] });
    api.deleteMyAccount.mockRejectedValue(new ApiClientError(409, { code: "ACCOUNT_DELETION_BLOCKED" }));
    await openDialog();
    fireEvent.change(await screen.findByLabelText("account.deleteTypeLabel"), {
      target: { value: "account.deleteWord" },
    });
    fireEvent.click(screen.getByRole("button", { name: "account.deleteConfirm" }));
    expect(await screen.findByText("account.deleteBlocked.returns:1")).toBeInTheDocument();
    expect(logout).not.toHaveBeenCalled();
    expect(toast).not.toHaveBeenCalledWith("account.deleteFailed", "error");
  });

  it("says so when the delete fails for another reason, and keeps the shopper signed in", async () => {
    api.getAccountDeletionCheck.mockResolvedValue({ canDelete: true, blockers: [] });
    api.deleteMyAccount.mockRejectedValue(new ApiClientError(500, { code: "INTERNAL" }));
    await openDialog();
    fireEvent.change(await screen.findByLabelText("account.deleteTypeLabel"), {
      target: { value: "account.deleteWord" },
    });
    fireEvent.click(screen.getByRole("button", { name: "account.deleteConfirm" }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith("account.deleteFailed", "error"));
    expect(logout).not.toHaveBeenCalled();
  });
});
