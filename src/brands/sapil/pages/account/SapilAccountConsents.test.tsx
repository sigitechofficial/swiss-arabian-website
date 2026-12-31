import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ getCommunicationPreferences: vi.fn(), setCommunicationPreference: vi.fn() }));
const wishes = vi.hoisted(() => ({ listSearchWishes: vi.fn(), cancelSearchWish: vi.fn() }));
const phones = vi.hoisted(() => ({ list: [] as object[], refresh: vi.fn() }));
const send = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/account/profile",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/features/account/api/customerAccount.service", async (load) => ({ ...(await load<object>()), ...api }));
vi.mock("@/features/search/api/searchWishes.service", async (load) => ({ ...(await load<object>()), ...wishes }));
vi.mock("@/features/account/hooks/useCustomerPhones", () => ({
  ACCOUNT_PHONES_ID: "account-phones",
  useCustomerPhones: () => {
    const save = { isPending: false, mutate: vi.fn() };
    return { list: { isPending: false, isError: false, data: phones.list }, create: save, remove: save, setPrimary: save, refresh: phones.refresh };
  },
}));
vi.mock("@/features/account/hooks/usePhoneVerification", () => ({ usePhoneVerification: () => ({ state: null, send }) }));
vi.mock("@/brands/sapil/i18n/SapilCopy", async (load) => ({ ...(await load<object>()), useSapilCopy: () => (key: string) => key }));
vi.mock("@/lib/i18n/ShopLocaleProvider", async (load) => ({ ...(await load<object>()), useShopTranslator: () => (key: string) => key }));
vi.mock("@/components/ui/Toaster", () => ({ toast: vi.fn() }));
vi.mock("@/providers/MarketProvider", () => ({ useMarket: () => ({ marketId: "UAE", catalogContext: { countryCode: "AE" }, regionOptions: [] }) }));
vi.mock("@/features/markets/hooks/useDestinationCountries", () => ({ useDestinationCountries: () => ({ destinations: ["AE"], startCountry: "AE" }) }));

import { SapilAccountProfilePage } from "./SapilAccountPages";

const page = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <SapilAccountProfilePage />
    </QueryClientProvider>,
  );
const email = { channel: "EMAIL", subscribed: false };
const whatsApp = (more: object) => ({ channels: [email, { channel: "WHATSAPP", subscribed: false, text: "News to +971500000001.", needsPhone: false, ...more }] });

describe("Sapil profile: marketing choices (ST-53)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    wishes.listSearchWishes.mockResolvedValue({ items: [] });
    phones.list = [{ id: "p1", phoneE164: "+971500000001", isPrimary: true, isVerified: false }];
  });

  it("nothing about WhatsApp or confirming a number while the market does not ask", async () => {
    api.getCommunicationPreferences.mockResolvedValue({ channels: [email] });
    page();
    expect(await screen.findByRole("checkbox", { name: "account.consentEMAIL" })).not.toBeChecked();
    expect(screen.queryByText("account.consentWHATSAPP")).toBeNull();
    expect(screen.queryByText("account.verifyPhone")).toBeNull();
  });

  it("the box has the backend's sentence, and a yes sends it back", async () => {
    api.getCommunicationPreferences.mockResolvedValue(whatsApp({}));
    api.setCommunicationPreference.mockResolvedValue(whatsApp({ subscribed: true }));
    page();
    fireEvent.click(await screen.findByRole("checkbox", { name: "News to +971500000001." }));
    await waitFor(() => expect(api.setCommunicationPreference).toHaveBeenCalledWith("WHATSAPP", true, "News to +971500000001."));
  });

  it("without a confirmed number: a link to the numbers, and a way to confirm one", async () => {
    api.getCommunicationPreferences.mockResolvedValue(whatsApp({ text: null, needsPhone: true }));
    page();
    expect(await screen.findByRole("link", { name: "account.consent.phoneFirst" })).toHaveAttribute("href", "#account-phones");
    fireEvent.click(screen.getByText("account.verifyPhone"));
    expect(send).toHaveBeenCalledWith(phones.list[0]);
  });
});

describe("Sapil profile: search alerts (SEARCH-MKT)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getCommunicationPreferences.mockResolvedValue({ channels: [email] });
  });

  it("lists them and stops one", async () => {
    wishes.listSearchWishes.mockResolvedValue({
      items: [{ id: "w1", askedAt: "2027-01-01T10:00:00.000Z", expiresAt: "2027-06-30T10:00:00.000Z", found: false }],
    });
    wishes.cancelSearchWish.mockResolvedValue({ ok: true });
    page();
    expect(await screen.findByText("searchAlertsAsked")).toBeInTheDocument();
    expect(screen.getByText("searchAlertsUntil")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "searchAlertsStopNamed" }));
    await waitFor(() => expect(wishes.cancelSearchWish).toHaveBeenCalledWith("w1"));
  });

  it("has no card without one", async () => {
    wishes.listSearchWishes.mockResolvedValue({ items: [] });
    page();
    await screen.findByRole("checkbox", { name: "account.consentEMAIL" });
    await waitFor(() => expect(wishes.listSearchWishes).toHaveBeenCalled());
    expect(screen.queryByText("searchAlertsTitle")).toBeNull();
    expect(screen.queryByTestId("account-search-alerts")).toBeNull();
  });
});
