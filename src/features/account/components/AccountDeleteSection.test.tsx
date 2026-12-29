import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";

const api = vi.hoisted(() => ({
  getAccountDeletionCheck: vi.fn(),
  deleteMyAccount: vi.fn(),
  AccountDeletionNotNowError: class extends Error {},
}));
vi.mock("../api/customerAccount.service", () => api);
vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string, values?: Record<string, unknown>) =>
    values && "count" in values ? `${key}:${values.count}` : values && "market" in values ? `${key}|${values.amount}|${values.market}` : key,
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

vi.mock("@/providers/MarketProvider", () => ({
  useOptionalMarket: () => ({ regionOptions: [{ id: "KWT", label: "الكويت" }] }),
}));

const brand = vi.hoisted(() => ({ features: {} as Record<string, boolean> }));
vi.mock("@/lib/brand/features", async (original) => {
  const real = await original<typeof import("@/lib/brand/features")>();
  return {
    ...real,
    brandFeatures: () => brand.features,
    brandLinkEnabled: (href: string) => real.brandLinkEnabled(href, brand.features as never),
  };
});

import { SapilAccountDeleteCard } from "@/brands/sapil/components/account/SapilAccountDeleteCard";
import { sapil } from "@/lib/brand/brands/sapil";
import { swissArabian } from "@/lib/brand/brands/swiss-arabian";
import { useAccountDeletedNotice } from "../accountDeletedNotice";
import { AccountDeletedNotice } from "./AccountDeletedNotice";
import { AccountDeleteSection } from "./AccountDeleteSection";

function wrap(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const BRANDS = [
  { name: "Swiss Arabian", Place: AccountDeleteSection, features: swissArabian.features },
  { name: "Sapil", Place: SapilAccountDeleteCard, features: sapil.features },
];
let current = BRANDS[0];

async function openDialog() {
  render(wrap(<current.Place />));
  fireEvent.click(screen.getByRole("button", { name: "account.delete" }));
  return screen.findByRole("dialog");
}

describe.each(BRANDS)("My Account -> Delete account ($name)", (shop) => {
  beforeEach(() => {
    current = shop;
    brand.features = shop.features;
    useAccountDeletedNotice.getState().close();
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
    expect(links.map((a) => a.getAttribute("href"))).toEqual(shop.features.subscriptions ? ["/account/orders", "/account/subscription"] : ["/account/orders"]);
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

  it("asks once more, for the new amount, when store credit arrived since the window was opened", async () => {
    const credit = (balance: string) => [{ balance, currencyCode: "AED", marketCode: "UAE", marketName: "United Arab Emirates" }];
    api.getAccountDeletionCheck
      .mockResolvedValueOnce({ canDelete: true, blockers: [], storeCredit: credit("80.00") })
      .mockResolvedValue({ canDelete: true, blockers: [], storeCredit: credit("95.00") });
    api.deleteMyAccount
      .mockRejectedValueOnce(new ApiClientError(409, { code: "ACCOUNT_DELETION_CREDIT_CHANGED" }))
      .mockResolvedValue({ deleted: true, anonymizedAt: "2026-12-28T10:00:00.000Z" });
    await openDialog();
    expect(await screen.findByText(/^account\.deleteStoreCreditIn\|.*80\.00.*\|United Arab Emirates$/)).toBeInTheDocument();
    const field = () => screen.getByLabelText("account.deleteTypeLabel") as HTMLInputElement;
    const confirm = () => screen.getByRole("button", { name: "account.deleteConfirm" });
    fireEvent.change(field(), { target: { value: "account.deleteWord" } });
    fireEvent.click(confirm());

    expect(await screen.findByRole("alert")).toHaveTextContent("account.deleteCreditChanged");
    expect(screen.getByText(/95\.00.*\|United Arab Emirates$/)).toBeInTheDocument();
    expect(field().value).toBe("");
    expect(confirm()).toBeDisabled();
    expect(logout).not.toHaveBeenCalled();

    fireEvent.change(field(), { target: { value: "account.deleteWord" } });
    fireEvent.click(confirm());
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
    expect(api.deleteMyAccount.mock.calls.map(([shown]) => shown[0].balance)).toEqual(["80.00", "95.00"]);
  });

  it("names the market as the country switch does", async () => {
    api.getAccountDeletionCheck.mockResolvedValue({
      canDelete: true,
      blockers: [],
      storeCredit: [{ balance: "5.000", currencyCode: "KWD", marketCode: "KWT", marketName: "Kuwait" }],
    });
    await openDialog();
    expect(await screen.findByText(/^account\.deleteStoreCreditIn\|.*\|الكويت$/)).toBeInTheDocument();
  });

  it("deletes only after the word is typed, then signs out and goes home", async () => {
    api.getAccountDeletionCheck.mockResolvedValue({ canDelete: true, blockers: [] });
    api.deleteMyAccount.mockResolvedValue({ deleted: true, anonymizedAt: "2026-12-21T10:00:00.000Z" });
    await openDialog();
    const confirm = await screen.findByRole("button", { name: "account.deleteConfirm" });
    expect(screen.getByText("account.deleteWhatOrders")).toBeInTheDocument();
    // Points are only named where the brand has them.
    expect(Boolean(screen.queryByText("account.deleteWhatPoints"))).toBe(shop.features.loyalty);
    // Said honestly: the newsletter address stays until the sending service has accepted its deletion.
    expect(screen.getByText("account.deleteWhatEmailService")).toBeInTheDocument();
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByLabelText("account.deleteTypeLabel"), { target: { value: "nope" } });
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByLabelText("account.deleteTypeLabel"), { target: { value: " account.deleteword " } });
    expect(confirm).toBeEnabled();
    fireEvent.click(confirm);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
    expect(api.deleteMyAccount).toHaveBeenCalledTimes(1);
    expect(logout).toHaveBeenCalled();
    // The page the shopper lands on says so, and keeps saying it until it is closed.
    const landed = within(render(<AccountDeletedNotice />, { container: document.body.appendChild(document.createElement("main")) }).container);
    expect(landed.getByRole("status")).toHaveTextContent("account.deleteDone");
    fireEvent.click(landed.getByText("account.deleteClose"));
    expect(landed.queryByText("account.deleteDone")).toBeNull();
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
    expect(useAccountDeletedNotice.getState().shown).toBe(false);
    expect(logout).not.toHaveBeenCalled();
    expect(toast).not.toHaveBeenCalledWith("account.deleteFailed", "error");
  });

  it("says plainly that it cannot be done just now while the server cannot close the store credit", async () => {
    api.getAccountDeletionCheck.mockResolvedValue({ canDelete: true, blockers: [], storeCredit: [{ balance: "80.00", currencyCode: "AED" }] });
    api.deleteMyAccount.mockRejectedValue(new api.AccountDeletionNotNowError());
    await openDialog();
    fireEvent.change(await screen.findByLabelText("account.deleteTypeLabel"), { target: { value: "account.deleteWord" } });
    fireEvent.click(screen.getByRole("button", { name: "account.deleteConfirm" }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith("account.deleteNotNow", "error"));
    expect(logout).not.toHaveBeenCalled();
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
