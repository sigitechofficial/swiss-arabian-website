import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCheckoutForm } from "./useCheckoutForm";

/** Which saved address the bag checkout fills in, and the country the order then goes to (point 780). */
const state = vi.hoisted(() => ({
  destinations: null as string[] | null,
  startCountry: null as string | null,
  deliveryKnown: true,
  marketCountry: "AE",
  addresses: [] as unknown[],
  session: null as unknown,
  loaded: Promise.resolve(),
}));

vi.mock("@/features/markets/hooks/useDestinationCountries", () => ({ useDestinationCountries: () => state }));
vi.mock("@/providers/MarketProvider", () => ({
  useMarket: () => ({ catalogContext: { zoneCode: "Z", countryCode: state.marketCountry }, regionOptions: [] }),
  useOptionalMarket: () => null,
}));
vi.mock("@/features/account/api/customerAccount.service", () => ({ listCustomerAddresses: async () => (await state.loaded, state.addresses) }));
vi.mock("@/features/account/hooks/useRegionSet", () => ({ useRegionSet: () => null }));
vi.mock("@/features/merchandising", () => ({
  useBagAddOnsState: () => ({ products: [], sections: [], loading: false }),
  railSourceOf: () => null,
}));
vi.mock("@/features/loyalty/hooks/useEarnPreview", () => ({ useEarnPreview: () => null }));
vi.mock("@/features/markets/hooks/useMarketCurrency", () => ({ useMarketCurrency: () => "AED" }));
vi.mock("./useCheckout", () => ({
  useCheckout: () => ({ session: state.session, status: "ready", deliveryMethods: [], paymentMethods: [], updating: false }),
}));
vi.mock("./useResumeHeldBag", () => ({ useResumeHeldBag: () => false }));
vi.mock("./useEarlyContact", () => ({ useEarlyContact: () => () => {} }));
vi.mock("./useDeliveryPlace", () => ({ useDeliveryPlace: () => {} }));
vi.mock("./usePayState", () => ({ usePayState: () => ({}) }));
vi.mock("./useTabbyPrescore", () => ({ useTabbyPrescore: () => ({}) }));
vi.mock("./useTabbyLang", () => ({ useTabbyLang: () => "en" }));
vi.mock("./useTamaraPrecheck", () => ({ useTamaraPrecheck: () => ({}) }));

const saved = (id: string, countryCode: string, isDefaultShipping = false) => ({
  id, countryCode, isDefaultShipping, fullName: `Name ${id}`, address1: `Street ${id}`, city: `City ${id}`, province: `Region ${id}`, postalCode: "1", phoneE164: null,
});

function open() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderHook(() => useCheckoutForm(), {
    wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
}
const settle = () => act(async () => { await new Promise((done) => setTimeout(done, 30)); });

beforeEach(() => {
  Object.assign(state, { destinations: null, startCountry: null, deliveryKnown: true, marketCountry: "AE", addresses: [], session: null, loaded: Promise.resolve() });
  useAuthStore.setState({ user: { id: "u1", email: "a@example.com", fullName: "Account Name" }, isAuthenticated: true } as never);
});

describe("the saved address at checkout", () => {
  it("one country: a default elsewhere is neither filled in nor offered", async () => {
    state.addresses = [saved("om", "OM", true), saved("ae", "AE")];
    const { result } = open();
    await waitFor(() => expect(result.current.shipping.address1).toBe("Street ae"));
    expect(result.current.addressChoices.map((a) => a.id)).toEqual(["ae"]);
    expect(result.current.activeAddressId).toBe("ae");
  });

  it("none fits: the address stays empty", async () => {
    state.addresses = [saved("om", "OM", true)];
    const { result } = open();
    await settle();
    expect(result.current.shipping).toMatchObject({ fullName: "Account Name", address1: "", city: "" });
    expect(result.current.addressChoices).toEqual([]);
  });

  it("the market's delivery not loaded yet: nothing is filled in", async () => {
    Object.assign(state, { deliveryKnown: false, addresses: [saved("ae", "AE", true)] });
    const { result, rerender } = open();
    await settle();
    expect(result.current.shipping.address1).toBe("");
    state.deliveryKnown = true;
    rerender();
    expect(result.current.shipping.address1).toBe("Street ae");
  });

  it("several countries: the default leads and takes the order to its country, not the visitor's", async () => {
    Object.assign(state, { marketCountry: "US", destinations: ["US", "GB", "DE"], startCountry: "US" });
    state.addresses = [saved("us", "US"), saved("gb", "GB", true), saved("ae", "AE")];
    const { result } = open();
    await waitFor(() => expect(result.current.shipping).toMatchObject({ address1: "Street gb", emirate: "Region gb" }));
    expect(result.current.countryCode).toBe("GB");
    expect(result.current.addressChoices.map((a) => a.id)).toEqual(["gb", "us"]);

    // Another saved address moves the order to its country and stays whole.
    act(() => result.current.chooseSavedAddress("us"));
    expect(result.current.countryCode).toBe("US");
    expect(result.current.shipping).toMatchObject({ fullName: "Name us", address1: "Street us", city: "City us" });
    expect(result.current.activeAddressId).toBe("us");

    // Another country by hand: the form is empty, no address of the previous country stays chosen.
    act(() => result.current.chooseDestination("DE"));
    expect(result.current.countryCode).toBe("DE");
    expect(result.current.shipping.address1).toBe("");
    expect(result.current.activeAddressId).toBeNull();
  });

  it("the address last given for this bag wins, with its country", async () => {
    Object.assign(state, { marketCountry: "US", destinations: ["US", "GB"], startCountry: "US" });
    state.addresses = [saved("us", "US", true)];
    state.session = {
      checkoutSessionId: "s1",
      savedAddress: { shipping: { countryCode: "GB", fullName: "Bag Name", address1: "Bag Street", city: "London" }, billing: null },
    };
    const { result } = open();
    await settle();
    expect(result.current.countryCode).toBe("GB");
    expect(result.current.shipping).toMatchObject({ fullName: "Bag Name", address1: "Bag Street", city: "London" });
  });

  it("the shopper is already in the address: their country and text stay", async () => {
    Object.assign(state, { marketCountry: "US", destinations: ["US", "GB"], startCountry: "US" });
    state.addresses = [saved("gb", "GB", true)];
    let arrive = () => {};
    state.loaded = new Promise<void>((done) => { arrive = done; });
    const { result } = open();
    await settle();
    document.body.innerHTML = '<form id="checkout-form"><input name="delAddr1"></form>';
    act(() => document.querySelector("input")!.focus());
    act(() => result.current.setShipping((prev) => ({ ...prev, address1: "Typed" })));
    arrive();
    await settle();
    expect(result.current.addressChoices.map((a) => a.id)).toEqual(["gb"]);
    expect(result.current.countryCode).toBe("US");
    expect(result.current.shipping.address1).toBe("Typed");
    document.body.innerHTML = "";
  });
});
