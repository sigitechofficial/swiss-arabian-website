import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ listStockAlerts: vi.fn(), cancelStockAlert: vi.fn() }));
vi.mock("../api/customerAccount.service", () => api);
vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key}:${Object.values(values).join("|")}` : key,
}));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => "en" }));
vi.mock("@/components/ui/Toaster", () => ({ toast: vi.fn() }));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));
vi.mock("@/components/ui/MediaImage", () => ({
  MediaImage: ({ src }: { src: string }) => <span data-testid="alert-picture" data-src={src} />,
}));

import { AccountStockAlertsSection } from "./AccountStockAlertsSection";

function wrap(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("AccountStockAlertsSection (back-in-stock alerts)", () => {
  beforeEach(() => {
    api.listStockAlerts.mockReset();
    api.cancelStockAlert.mockReset();
  });

  it("shows each alert as a product row: picture, linked name, when it was asked, a named stop button", async () => {
    api.listStockAlerts.mockResolvedValue({
      items: [
        {
          id: "a1",
          productId: "p1",
          productName: "Violet & Peach",
          slug: "violet-and-peach",
          sku: "VPEA107501",
          zoneCode: "UAE",
          imageUrl: "https://cdn.example/violet.jpg",
          createdAt: "2026-12-12T10:00:00.000Z",
        },
      ],
    });
    api.cancelStockAlert.mockResolvedValue({ cancelled: true });
    render(wrap(<AccountStockAlertsSection />));
    const name = await screen.findByRole("link", { name: "Violet & Peach" });
    expect(name).toHaveAttribute("href", "/products/violet-and-peach");
    expect(screen.getByTestId("alert-picture")).toHaveAttribute("data-src", "https://cdn.example/violet.jpg");
    expect(screen.getByText("stockAlertsSince:12 Dec 2026")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "stockAlertsStopNamed:Violet & Peach" }));
    await waitFor(() => expect(api.cancelStockAlert).toHaveBeenCalledWith("a1"));
  });

  it("invites the shopper to browse when there are no alerts", async () => {
    api.listStockAlerts.mockResolvedValue({ items: [] });
    render(wrap(<AccountStockAlertsSection />));
    expect(await screen.findByText("stockAlertsEmpty")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "stockAlertsBrowse" })).toHaveAttribute("href", "/collections");
  });
});
