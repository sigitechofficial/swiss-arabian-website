import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api/apiError";
import { useAuthStore } from "@/stores/useAuthStore";
import { SubscriptionCheckoutPageView } from "./SubscriptionCheckoutPageView";
import { confirmTestMarket, resetTestMarket, testSubscriptionSettings } from "../testing/subscriptionMarket";

const api = vi.hoisted(() => ({
  getSubscriptionSettings: vi.fn(),
  listSubscriptionPlans: vi.fn(),
  getSubscriptionConsent: vi.fn(),
  getMySubscription: vi.fn(),
  listSubscriptionDeliveryMethods: vi.fn(),
  readSubscriptionCheckout: vi.fn(),
  beginSubscriptionCheckout: vi.fn(),
  registerSubscription: vi.fn(),
}));
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
const getStripe = vi.hoisted(() => vi.fn());

vi.mock("../api/subscription.api", () => api);
vi.mock("@/lib/stripe/getStripe", () => ({ getStripe: (...args: unknown[]) => getStripe(...args) }));
vi.mock("@stripe/react-stripe-js", () => ({
  Elements: ({ children }: { children: ReactNode }) => <div data-testid="stripe-elements">{children}</div>,
  PaymentElement: () => <div>Card form</div>,
  useStripe: () => null,
  useElements: () => null,
}));
vi.mock("@/features/account/api/customerAccount.service", () => ({
  listCustomerAddresses: vi.fn(async () => [
    { id: "addr-1", address1: "1 Rose Street", city: "Dubai", firstName: "A", lastName: "B", fullName: "A B", phoneE164: "+971500000000", province: "Dubai", postalCode: "", countryCode: "AE" },
  ]),
  createCustomerAddress: vi.fn(),
  updateCustomerAddress: vi.fn(),
}));
// The market country's address regions, as the backend serves them (admin Settings → Address regions).
const regionsOff = vi.hoisted(() => ({ on: false, format: null as { fields: { key: string; required?: boolean }[] } | null }));
vi.mock("@/features/account/hooks/useRegionSet", async () => {
  const { toRegionSet } = await import("@/features/account/utils/addressRegions");
  const uae = {
    countryCode: "AE",
    kind: "EMIRATE",
    regions: [{ name: "Abu Dhabi" }, { name: "Dubai" }, { name: "Sharjah" }],
  };
  const classic = toRegionSet(uae);
  let own: ReturnType<typeof toRegionSet> = null;
  return {
    useRegionSet: (country?: string | null) => {
      if (regionsOff.on || country !== "AE") return null;
      return regionsOff.format ? (own ??= toRegionSet({ ...uae, format: regionsOff.format })) : classic;
    },
  };
});
vi.mock("@/providers/MarketProvider", () => ({
  useMarket: () => ({ catalogContext: { zoneCode: "KWT", countryCode: "AE", currencyCode: "KWD" }, regionOptions: [] }),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/subscriptions/MONTHLY_65/checkout",
  useRouter: () => router,
}));
vi.mock("next/link", () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

const plan = {
  planCode: "MONTHLY_65",
  name: "Monthly",
  description: null,
  amount: "65.000",
  shippingMode: "INCLUDED",
  shippingAmount: "0.000",
  monthlyTotal: "65.000",
  currencyCode: "KWD",
  intervalUnit: "MONTH",
  intervalCount: 1,
  versionNumber: 1,
  publishedAt: "2026-10-19T00:00:00.000Z",
  surpriseAudiences: ["MEN", "WOMEN"],
};

const view = {
  subscriptionId: "sub-1",
  cycleReference: "sub:sub-1:cycle:1",
  chargeMode: "CUSTOMER_PRESENT",
  status: "PENDING_ACTIVATION",
  currencyCode: "KWD",
  amount: "65.000",
  shippingAmount: "0.000",
  monthlyTotal: "65.000",
  publishableKey: "pk_live_kwt",
  providerCode: "stripe",
  testMode: false,
  clientSecret: null as string | null,
  paymentState: "NOT_STARTED",
};

const pending = {
  id: "sub-1",
  planCode: "MONTHLY_65",
  status: "PENDING_ACTIVATION",
  customerAddressId: "addr-1",
  actions: {},
};

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <SubscriptionCheckoutPageView planCode="MONTHLY_65" />
    </QueryClientProvider>,
  );
}

describe("subscription checkout", () => {
  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset());
    router.push.mockReset();
    router.replace.mockReset();
    getStripe.mockReset();
    getStripe.mockResolvedValue({});
    api.getSubscriptionSettings.mockResolvedValue(testSubscriptionSettings({ programName: "Club Kuwait" }));
    api.listSubscriptionPlans.mockResolvedValue([plan]);
    api.getSubscriptionConsent.mockImplementation(async (_zone: string, kind = "REGISTRATION") =>
      kind === "CARD_MANDATE"
        ? (() => {
            throw new Error("The card authorisation is part of the agreement; it is never fetched on its own");
          })()
        : kind === "DISCLOSURE"
          ? { available: false, version: null, text: null, textHash: null, publishedAt: null }
          : { available: true, version: "v1", text: "Agreement text.", textHash: "r".repeat(64), publishedAt: null },
    );
    api.listSubscriptionDeliveryMethods.mockResolvedValue([
      { zoneDeliveryMethodId: "zdm-1", deliveryMethodId: "dm-1", partnerCode: "p", methodCode: "standard", name: "Standard", estimatedFee: null },
    ]);
    confirmTestMarket("KWT");
    useAuthStore.setState({ isAuthenticated: true, bootstrapped: true, user: { id: "c", email: "a@b.c" } } as never);
  });

  afterEach(() => {
    cleanup();
    sessionStorage.clear();
    window.history.replaceState(null, "", "/");
    useAuthStore.getState().reset();
    resetTestMarket();
  });

  it("does not open when the market's subscription setting is off", async () => {
    api.getSubscriptionSettings.mockResolvedValue(testSubscriptionSettings({ enabled: false, programName: "Club Kuwait" }));
    renderPage();
    expect(await screen.findByText("Club Kuwait isn’t available in this market")).toBeInTheDocument();
    expect(api.listSubscriptionPlans).not.toHaveBeenCalled();
    expect(api.registerSubscription).not.toHaveBeenCalled();
  });

  it("names the programme from the settings and uses the market's country, never a default", async () => {
    renderPage();
    expect((await screen.findAllByText("Club Kuwait")).length).toBeGreaterThan(0);
    await waitFor(() => expect(api.listSubscriptionDeliveryMethods).toHaveBeenCalledWith("KWT", "AE"));
    expect(screen.queryByText(/AED/)).not.toBeInTheDocument();
  });

  it("offers only addresses in the market's country, also when the default one is elsewhere (point 780)", async () => {
    const { listCustomerAddresses } = await import("@/features/account/api/customerAccount.service");
    const home = (await listCustomerAddresses())[0]!;
    vi.mocked(listCustomerAddresses).mockResolvedValueOnce([
      { ...home, id: "addr-om", address1: "9 Muscat Road", city: "Muscat", countryCode: "OM", isDefaultShipping: true },
      home,
    ]);
    renderPage();
    expect((await screen.findAllByText(/1 Rose Street/)).length).toBeGreaterThan(0);
    expect(screen.queryByText(/9 Muscat Road/)).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /9 Muscat Road/ })).not.toBeInTheDocument();
  });

  it("a saved address that arrives late does not replace what the shopper types (point 782)", async () => {
    const { listCustomerAddresses } = await import("@/features/account/api/customerAccount.service");
    const book = await listCustomerAddresses();
    let arrive = () => {};
    vi.mocked(listCustomerAddresses).mockImplementationOnce(
      () => new Promise((done) => { arrive = () => done(book); }),
    );
    const { container } = renderPage();
    const name = await waitFor(() => {
      const input = container.querySelector<HTMLInputElement>('input[name="delFirstName"]');
      expect(input).not.toBeNull();
      return input!;
    });
    fireEvent.focus(name);
    fireEvent.change(name, { target: { value: "Typed" } });
    arrive();
    // Offered to choose, not filled in.
    fireEvent.click(await screen.findByRole("combobox", { name: "Saved address" }));
    expect(screen.getByRole("option", { name: /1 Rose Street/ })).toBeInTheDocument();
    expect(container.querySelector<HTMLInputElement>('input[name="delFirstName"]')?.value).toBe("Typed");
    expect(container.querySelector("[data-saved-address]")).toBeNull();
  });

  it("before the sign-up exists, shows the market's no-card-form payment from the settings", async () => {
    api.getSubscriptionSettings.mockResolvedValue(
      testSubscriptionSettings({ programName: "Club Kuwait", customerPaymentStep: "NONE" }),
    );
    renderPage();
    expect(
      await screen.findByText("No card details needed. The payment is confirmed as soon as you continue."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Visa, Mastercard, American Express")).not.toBeInTheDocument();
    expect(api.readSubscriptionCheckout).not.toHaveBeenCalled();
  });

  it("shows a delivery-method failure as an error with retry, not as 'no methods'", async () => {
    api.listSubscriptionDeliveryMethods.mockRejectedValue(new ApiClientError(503, { code: "SHOP_UNREACHABLE" }));
    renderPage();
    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("resumes ?agreement= by reading only: no payment is opened before the shopper ticks the agreement", async () => {
    window.history.replaceState(null, "", "/subscriptions/MONTHLY_65/checkout?agreement=sub-1");
    api.getMySubscription.mockResolvedValue(pending);
    api.readSubscriptionCheckout.mockResolvedValue(view);
    api.beginSubscriptionCheckout.mockResolvedValue({ ...view, clientSecret: "pi_1_secret_x" });
    renderPage();
    await waitFor(() => expect(api.readSubscriptionCheckout).toHaveBeenCalledWith("sub-1", "KWT"));
    expect(api.beginSubscriptionCheckout).not.toHaveBeenCalled();
    const submit = await screen.findByRole("button", { name: /Continue/ });
    expect(submit).toBeDisabled();
    // One tick: the agreement holds the card authorisation, with the amount in its sentence.
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes).toHaveLength(1);
    expect(boxes[0]).toHaveAccessibleName(/^I agree to the subscription agreement ?, including monthly charges of KWD 65.000 to this card until I cancel/);
    fireEvent.click(boxes[0]);
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.click(submit);
    // The payment step records the agreement as shown (version and hash) with the card.
    await waitFor(() =>
      expect(api.beginSubscriptionCheckout).toHaveBeenCalledWith(
        "sub-1",
        expect.objectContaining({ zoneCode: "KWT", consentTextVersion: "v1", consentTextHash: "r".repeat(64), recurringUseAccepted: true }),
      ),
    );
    // The live key is used as the backend gives it.
    await waitFor(() => expect(getStripe).toHaveBeenCalledWith("pk_live_kwt"));
    // U123: with the payment step open, the recorded tick shows as ticked and can't be undone.
    expect(screen.getByRole("checkbox")).toBeChecked();
    expect(screen.getByRole("checkbox")).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(screen.getByRole("checkbox"));
    expect(screen.getByRole("checkbox")).toBeChecked();
    expect(api.registerSubscription).not.toHaveBeenCalled();
  });

  it("shows payment-method-not-available for a provider without a card form here", async () => {
    window.history.replaceState(null, "", "/subscriptions/MONTHLY_65/checkout?agreement=sub-1");
    api.getMySubscription.mockResolvedValue(pending);
    api.readSubscriptionCheckout.mockResolvedValue({ ...view, providerCode: "paymob", clientSecret: "secret" });
    renderPage();
    expect(
      await screen.findByText("This payment method isn’t available on this site yet. Nothing was charged. Please contact us to continue."),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("stripe-elements")).not.toBeInTheDocument();
    expect(getStripe).not.toHaveBeenCalled();
  });

  it("takes a payment the provider confirms on the server (test payment) with no card form", async () => {
    window.history.replaceState(null, "", "/subscriptions/MONTHLY_65/checkout?agreement=sub-1");
    api.getMySubscription.mockResolvedValue(pending);
    api.readSubscriptionCheckout.mockResolvedValue({
      ...view,
      providerCode: "smoke_payment",
      customerPaymentStep: "NONE",
      clientSecret: null,
      publishableKey: null,
    });
    renderPage();
    expect(
      await screen.findByText("No card details needed. The payment is confirmed as soon as you continue."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/isn’t available on this site/)).not.toBeInTheDocument();
    expect(screen.queryByTestId("stripe-elements")).not.toBeInTheDocument();
    expect(getStripe).not.toHaveBeenCalled();
  });

  it("a saved address without a city: its fields open with the message, and that address is completed, not a second one (785)", async () => {
    const account = await import("@/features/account/api/customerAccount.service");
    const home = (await account.listCustomerAddresses())[0]!;
    vi.mocked(account.listCustomerAddresses).mockResolvedValueOnce([{ ...home, city: "" }]);
    sessionStorage.setItem("sa-sub-draft:MONTHLY_65", JSON.stringify({ mode: "SURPRISE", selected: [], audience: "MEN" }));
    api.registerSubscription.mockResolvedValue({ ...pending, id: "sub-c" });
    api.getMySubscription.mockResolvedValue({ ...pending, id: "sub-c" });
    api.readSubscriptionCheckout.mockResolvedValue({ ...view, subscriptionId: "sub-c" });
    api.beginSubscriptionCheckout.mockResolvedValue({ ...view, subscriptionId: "sub-c", clientSecret: "pi_c" });
    const { container } = renderPage();
    expect(await screen.findByText("City is required")).toBeInTheDocument();
    expect(container.querySelector("[data-saved-address]")).toBeNull();
    expect(screen.getByRole("combobox", { name: "Saved address" })).toHaveTextContent("1 Rose Street");
    for (const box of screen.getAllByRole("checkbox")) fireEvent.click(box);
    const submit = screen.getByRole("button", { name: /Continue/ });
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.click(submit);
    expect(api.registerSubscription).not.toHaveBeenCalled();

    fireEvent.change(container.querySelector('input[name="delCity"]')!, { target: { value: "Dubai Marina" } });
    await waitFor(() => expect(screen.queryByText("City is required")).not.toBeInTheDocument());
    fireEvent.click(submit);
    await waitFor(() => expect(api.registerSubscription).toHaveBeenCalled());
    expect(account.updateCustomerAddress).toHaveBeenCalledWith("addr-1", expect.objectContaining({ city: "Dubai Marina", address1: "1 Rose Street" }));
    expect(account.createCustomerAddress).not.toHaveBeenCalled();
    expect(api.registerSubscription.mock.calls[0]![0]).toMatchObject({ customerAddressId: "addr-1" });
  });

  it("a country's own address fields can be typed in, and are saved as the address lines", async () => {
    regionsOff.format = { fields: [{ key: "area", required: true }, { key: "block", required: true }, { key: "street", required: true }] };
    try {
      const account = await import("@/features/account/api/customerAccount.service");
      const home = (await account.listCustomerAddresses())[0]!;
      vi.mocked(account.listCustomerAddresses).mockResolvedValueOnce([home]);
      vi.mocked(account.createCustomerAddress).mockResolvedValueOnce({ ...home, id: "addr-new" });
      sessionStorage.setItem("sa-sub-draft:MONTHLY_65", JSON.stringify({ mode: "SURPRISE", selected: [], audience: "MEN" }));
      api.registerSubscription.mockResolvedValue({ ...pending, id: "sub-n" });
      api.getMySubscription.mockResolvedValue({ ...pending, id: "sub-n" });
      api.readSubscriptionCheckout.mockResolvedValue({ ...view, subscriptionId: "sub-n" });
      api.beginSubscriptionCheckout.mockResolvedValue({ ...view, subscriptionId: "sub-n", clientSecret: "pi_n" });
      const { container } = renderPage();
      await waitFor(() => expect(container.querySelector("[data-saved-address]")).not.toBeNull());
      fireEvent.click(screen.getByRole("combobox", { name: "Saved address" }));
      fireEvent.click(await screen.findByRole("option", { name: /new address/i }));
      const type = (name: string, value: string) => {
        fireEvent.change(container.querySelector(`input[name="${name}"]`)!, { target: { value } });
        expect(container.querySelector(`input[name="${name}"]`)).toHaveValue(value);
      };
      type("delPart-area", "Marina");
      type("delPart-block", "3");
      type("delPart-street", "12");
      type("delFirstName", "New");
      type("delLastName", "Person");
      fireEvent.change(container.querySelector('input[name="delPhone"]')!, { target: { value: "501234567" } });
      fireEvent.click(screen.getByRole("combobox", { name: "Emirate" }));
      fireEvent.click(await screen.findByRole("option", { name: "Dubai" }));
      for (const box of screen.getAllByRole("checkbox")) fireEvent.click(box);
      const submit = screen.getByRole("button", { name: /Continue/ });
      await waitFor(() => expect(submit).toBeEnabled());
      fireEvent.click(submit);
      await waitFor(() => expect(account.createCustomerAddress).toHaveBeenCalled());
      expect(vi.mocked(account.createCustomerAddress).mock.calls.at(-1)![0]).toMatchObject({
        firstName: "New", lastName: "Person",
        address1: "Block 3, Street 12", city: "Marina", province: "Dubai",
      });
    } finally {
      regionsOff.format = null;
    }
  });

  it("continues the existing unpaid sign-up when register answers SUB_PENDING_SIGNUP_EXISTS", async () => {
    sessionStorage.setItem("sa-sub-draft:MONTHLY_65", JSON.stringify({ mode: "SURPRISE", selected: [], audience: "MEN" }));
    api.registerSubscription.mockRejectedValue(
      new ApiClientError(409, { code: "SUB_PENDING_SIGNUP_EXISTS", message: "You already started this." }, undefined, {
        subscriptionId: "sub-9",
        planCode: "MONTHLY_65",
      }),
    );
    api.getMySubscription.mockResolvedValue({ ...pending, id: "sub-9" });
    api.readSubscriptionCheckout.mockResolvedValue({ ...view, subscriptionId: "sub-9" });
    api.beginSubscriptionCheckout.mockResolvedValue({ ...view, subscriptionId: "sub-9", clientSecret: "pi_9_secret" });
    renderPage();
    fireEvent.click(await screen.findByRole("combobox", { name: "Saved address" }));
    fireEvent.click(screen.getByRole("option", { name: "A B, 1 Rose Street, Dubai" }));
    for (const box of screen.getAllByRole("checkbox")) fireEvent.click(box);
    const submit = screen.getByRole("button", { name: /Continue/ });
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.click(submit);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/subscriptions/MONTHLY_65/checkout?agreement=sub-9", { scroll: false }));
    await waitFor(() => expect(api.beginSubscriptionCheckout).toHaveBeenCalledWith("sub-9", expect.anything()));
    expect(sessionStorage.getItem("sa-sub-agreement:MONTHLY_65")).toBe("sub-9");
    expect(screen.queryByText("You already started this.")).not.toBeInTheDocument();
  });

  it("can be completed in a country that has no address regions (the region is optional text)", async () => {
    regionsOff.on = true;
    try {
      sessionStorage.setItem("sa-sub-draft:MONTHLY_65", JSON.stringify({ mode: "SURPRISE", selected: [], audience: "MEN" }));
      api.registerSubscription.mockResolvedValue({ ...pending, id: "sub-free-text" });
      api.getMySubscription.mockResolvedValue({ ...pending, id: "sub-free-text" });
      api.readSubscriptionCheckout.mockResolvedValue({ ...view, subscriptionId: "sub-free-text" });
      api.beginSubscriptionCheckout.mockResolvedValue({ ...view, subscriptionId: "sub-free-text", clientSecret: "pi_x" });
      renderPage();
      fireEvent.click(await screen.findByRole("combobox", { name: "Saved address" }));
      fireEvent.click(screen.getByRole("option", { name: "A B, 1 Rose Street, Dubai" }));
      for (const box of screen.getAllByRole("checkbox")) fireEvent.click(box);
      const submit = screen.getByRole("button", { name: /Continue/ });
      await waitFor(() => expect(submit).toBeEnabled());
      fireEvent.click(submit);
      await waitFor(() => expect(api.beginSubscriptionCheckout).toHaveBeenCalledWith("sub-free-text", expect.anything()));
    } finally {
      regionsOff.on = false;
    }
  });

  it("sends the plan version it showed, and shows the new price when the plan's price changed meanwhile (D53)", async () => {
    sessionStorage.setItem("sa-sub-draft:MONTHLY_65", JSON.stringify({ mode: "SURPRISE", selected: [], audience: "MEN" }));
    api.registerSubscription.mockRejectedValue(
      new ApiClientError(409, { code: "SUB_PLAN_PRICE_CHANGED", message: "The price of this plan has just changed. Please check the new price and try again." }),
    );
    renderPage();
    fireEvent.click(await screen.findByRole("combobox", { name: "Saved address" }));
    fireEvent.click(screen.getByRole("option", { name: "A B, 1 Rose Street, Dubai" }));
    for (const box of screen.getAllByRole("checkbox")) fireEvent.click(box);
    const submit = screen.getByRole("button", { name: /Continue/ });
    await waitFor(() => expect(submit).toBeEnabled());
    api.listSubscriptionPlans.mockResolvedValue([{ ...plan, amount: "70.000", monthlyTotal: "70.000", versionNumber: 2 }]);
    fireEvent.click(submit);
    await waitFor(() => expect(api.registerSubscription).toHaveBeenCalled());
    expect(api.registerSubscription.mock.calls[0]![0]).toMatchObject({ planVersionNumber: 1 });
    expect((await screen.findAllByText("The price of this plan has just changed. Please check the new price and try again.")).length).toBeGreaterThan(0);
    // The plans are read again, so the page now shows the new price.
    await waitFor(() => expect(api.listSubscriptionPlans).toHaveBeenCalledTimes(2));
    expect(api.beginSubscriptionCheckout).not.toHaveBeenCalled();
  });

  it("starts a new sign-up when this tab's earlier one for the same choices has closed (F62)", async () => {
    sessionStorage.setItem("sa-sub-draft:MONTHLY_65", JSON.stringify({ mode: "SURPRISE", selected: [], audience: "MEN" }));
    // The first call replays the tab's earlier sign-up, which expired; the second (a new key) makes one.
    api.registerSubscription
      .mockResolvedValueOnce({ ...pending, id: "sub-old", status: "CANCELLED" })
      .mockResolvedValueOnce({ ...pending, id: "sub-new" });
    api.getMySubscription.mockResolvedValue({ ...pending, id: "sub-new" });
    api.readSubscriptionCheckout.mockResolvedValue({ ...view, subscriptionId: "sub-new" });
    api.beginSubscriptionCheckout.mockResolvedValue({ ...view, subscriptionId: "sub-new", clientSecret: "pi_new_secret" });
    renderPage();
    fireEvent.click(await screen.findByRole("combobox", { name: "Saved address" }));
    fireEvent.click(screen.getByRole("option", { name: "A B, 1 Rose Street, Dubai" }));
    for (const box of screen.getAllByRole("checkbox")) fireEvent.click(box);
    const submit = screen.getByRole("button", { name: /Continue/ });
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.click(submit);
    await waitFor(() => expect(api.beginSubscriptionCheckout).toHaveBeenCalledWith("sub-new", expect.anything()));
    expect(api.registerSubscription).toHaveBeenCalledTimes(2);
    const [first, second] = api.registerSubscription.mock.calls.map((call) => call[1]);
    expect(second).not.toBe(first);
    expect(api.beginSubscriptionCheckout).not.toHaveBeenCalledWith("sub-old", expect.anything());
    expect(sessionStorage.getItem("sa-sub-agreement:MONTHLY_65")).toBe("sub-new");
  });

  it("opened from a closed sign-up's link, a new sign-up takes over the address (F62)", async () => {
    window.history.replaceState(null, "", "/subscriptions/MONTHLY_65/checkout?agreement=sub-old");
    sessionStorage.setItem("sa-sub-draft:MONTHLY_65", JSON.stringify({ mode: "SURPRISE", selected: [], audience: "MEN" }));
    api.getMySubscription.mockImplementation(async (id: string) =>
      id === "sub-old" ? { ...pending, id: "sub-old", status: "CANCELLED" } : { ...pending, id: "sub-new" },
    );
    api.registerSubscription.mockResolvedValue({ ...pending, id: "sub-new" });
    api.readSubscriptionCheckout.mockResolvedValue({ ...view, subscriptionId: "sub-new" });
    api.beginSubscriptionCheckout.mockResolvedValue({ ...view, subscriptionId: "sub-new", clientSecret: "pi_new_secret" });
    renderPage();
    fireEvent.click(await screen.findByRole("combobox", { name: "Saved address" }));
    fireEvent.click(screen.getByRole("option", { name: "A B, 1 Rose Street, Dubai" }));
    for (const box of screen.getAllByRole("checkbox")) fireEvent.click(box);
    const submit = screen.getByRole("button", { name: /Continue/ });
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.click(submit);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/subscriptions/MONTHLY_65/checkout?agreement=sub-new", { scroll: false }));
    expect(api.beginSubscriptionCheckout).not.toHaveBeenCalledWith("sub-old", expect.anything());
  });
});
