import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/useAuthStore";
import { addressLines } from "../utils/addressSnapshot";
import { useCheckoutForm } from "./useCheckoutForm";

/** Which saved address the bag checkout fills in, and the country the order then goes to (point 780). */
const state = vi.hoisted(() => ({
  destinations: null as string[] | null,
  startCountry: null as string | null,
  deliveryKnown: true,
  marketCountry: "AE",
  addresses: [] as unknown[],
  session: null as unknown,
  regionSet: null as unknown,
  loaded: Promise.resolve(),
  submit: vi.fn(async (..._sent: unknown[]) => "order-1"),
}));

vi.mock("@/features/markets/hooks/useDestinationCountries", () => ({ useDestinationCountries: () => state }));
vi.mock("@/providers/MarketProvider", () => ({
  useMarket: () => ({ catalogContext: { zoneCode: "Z", countryCode: state.marketCountry }, regionOptions: [] }),
  useOptionalMarket: () => null,
}));
vi.mock("@/features/account/api/customerAccount.service", () => ({ listCustomerAddresses: async () => (await state.loaded, state.addresses) }));
vi.mock("@/features/account/hooks/useRegionSet", () => ({ useRegionSet: () => state.regionSet }));
vi.mock("@/features/merchandising", () => ({
  useBagAddOnsState: () => ({ products: [], sections: [], loading: false }),
  railSourceOf: () => null,
}));
vi.mock("@/features/loyalty/hooks/useEarnPreview", () => ({ useEarnPreview: () => null }));
vi.mock("@/features/markets/hooks/useMarketCurrency", () => ({ useMarketCurrency: () => "AED" }));
vi.mock("./useCheckout", () => ({
  useCheckout: () => ({ submitCheckout: state.submit, session: state.session, status: "ready", deliveryMethods: [], paymentMethods: [], updating: false }),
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
  Object.assign(state, { destinations: null, startCountry: null, deliveryKnown: true, marketCountry: "AE", addresses: [], session: null, regionSet: null, loaded: Promise.resolve() });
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

  it("a saved address chosen after typing in the country's own fields is the one sent, not the typed one", async () => {
    state.addresses = [saved("ae", "AE")];
    const { result } = open();
    await waitFor(() => expect(result.current.addressChoices).toHaveLength(1));
    act(() => result.current.setShippingPart("street", "Typed Street"));
    expect(result.current.shippingParts).toEqual({ street: "Typed Street" });
    act(() => result.current.chooseSavedAddress("ae"));
    expect(result.current.shippingParts).toEqual({});
    expect(result.current.shipping.address1).toBe("Street ae");
  });

  it("a saved address to complete opens in the country's own fields, and is sent as they are left", async () => {
    state.regionSet = {
      countryCode: "AE", kind: "REGION", regions: ["Region ae"], aliases: {}, areas: {},
      format: ["district", "street", "building", "flat"].map((key) => ({ key, required: key !== "flat" })),
    };
    useAuthStore.setState({ user: { id: "u1", email: "a@example.com", fullName: "Account Name", phoneE164: null }, isAuthenticated: true } as never);
    state.addresses = [{ ...saved("ae", "AE", true), address1: "District Al Hamra, King Fahd Road", address2: "Flat 5" }];
    const { result } = open();
    await waitFor(() => expect(result.current.addressToCorrect).toBe("ae"));
    expect(result.current.shippingParts).toEqual({ district: "Al Hamra", street: "King Fahd Road", flat: "5" });
    // The flat is emptied: the old second line must not come back.
    act(() => result.current.setShippingPart("flat", ""));
    expect(result.current.shippingParts).toMatchObject({ district: "Al Hamra", flat: "" });
    expect(addressLines(result.current.shipping, result.current.shippingParts)).toMatchObject({
      address1: "District Al Hamra, King Fahd Road", address2: "",
    });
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

/** Point 782: what the box shows is what is sent, whatever loads first. */
describe("name, phone and address go together", () => {
  const account = { id: "u1", email: "a@example.com", fullName: "Account Name", phoneE164: "+971500000001" };
  const gift = { ...saved("gift", "AE", true), fullName: "Gift Person", phoneE164: "+971500000002", address2: "Floor 2" };
  const giftFields = { fullName: "Gift Person", phone: "+971500000002", address1: "Street gift", address2: "Floor 2" };
  const bag = {
    checkoutSessionId: "s1",
    savedAddress: { shipping: { countryCode: "AE", fullName: "Bag Person", phone: "+971500000003", address1: "Bag Street", city: "Ajman" }, billing: null },
  };
  const signIn = (user: unknown) => act(() => useAuthStore.setState({ user, isAuthenticated: true } as never));
  const late = () => {
    let arrive = () => {};
    state.loaded = new Promise<void>((done) => { arrive = done; });
    return async () => { arrive(); await settle(); };
  };
  /** Sends the order the way Apple Pay / Google Pay do: the same values as the Pay button. */
  async function sent(result: { current: ReturnType<typeof useCheckoutForm> }) {
    document.body.innerHTML = '<form id="checkout-form"></form>';
    state.submit.mockClear();
    await act(async () => { await result.current.placeOrderForWallet(); });
    document.body.innerHTML = "";
    return (state.submit.mock.calls[0]![0] as { shipping: unknown }).shipping;
  }
  async function boxIsSent(result: { current: ReturnType<typeof useCheckoutForm> }, fields: object) {
    expect(result.current.activeSavedAddress).toMatchObject(fields);
    expect(await sent(result)).toEqual(result.current.activeSavedAddress);
  }

  it("the account first, the addresses later", async () => {
    signIn(account);
    state.addresses = [gift];
    const arrive = late();
    const { result } = open();
    await settle();
    expect(result.current.shipping).toMatchObject({ fullName: "Account Name", phone: account.phoneE164, address1: "" });
    await arrive();
    await boxIsSent(result, giftFields);
  });

  it("the addresses first, the account later", async () => {
    signIn(null);
    state.addresses = [gift];
    const { result } = open();
    await settle();
    signIn(account);
    await settle();
    await boxIsSent(result, giftFields);
  });

  it("the account and an address, then the address given for this bag: nothing of the first stays", async () => {
    signIn(account);
    state.addresses = [gift];
    const { result, rerender } = open();
    await waitFor(() => expect(result.current.shipping.address1).toBe("Street gift"));
    state.session = bag;
    rerender();
    await settle();
    expect(result.current.activeSavedAddress).toBeNull();
    expect(await sent(result)).toMatchObject({ fullName: "Bag Person", phone: "+971500000003", address1: "Bag Street", address2: "", city: "Ajman" });
  });

  it("the address given for this bag first, the saved ones later: it stays as given", async () => {
    signIn(account);
    Object.assign(state, { session: bag, addresses: [gift] });
    const arrive = late();
    const { result } = open();
    await settle();
    await arrive();
    expect(result.current.activeSavedAddress).toBeNull();
    expect(await sent(result)).toMatchObject({ fullName: "Bag Person", address1: "Bag Street", address2: "" });
  });

  it("the given address is a saved one with another name: the box shows the name that is sent", async () => {
    signIn(account);
    Object.assign(state, {
      session: { ...bag, savedAddress: { shipping: { ...bag.savedAddress.shipping, address1: "Street gift", city: "City gift" }, billing: null } },
      addresses: [gift],
    });
    const { result } = open();
    await waitFor(() => expect(result.current.activeAddressId).toBe("gift"));
    await boxIsSent(result, { fullName: "Bag Person", phone: "+971500000003", address1: "Street gift" });
  });

  it("a saved address without a phone is shown and sent with the account's", async () => {
    signIn(account);
    state.addresses = [{ ...gift, phoneE164: null }, saved("other", "AE")];
    const { result } = open();
    await waitFor(() => expect(result.current.activeAddressId).toBe("gift"));
    await boxIsSent(result, { fullName: "Gift Person", phone: account.phoneE164 });
    act(() => result.current.chooseSavedAddress("other"));
    await boxIsSent(result, { fullName: "Name other", phone: account.phoneE164, address2: "" });
  });

  it("a typed name is not replaced by an address that arrives later; choosing it does", async () => {
    signIn(account);
    state.addresses = [gift];
    const arrive = late();
    const { result } = open();
    await settle();
    act(() => result.current.bindShipping("fullName").onChange({ target: { value: "Typed Name" } } as never));
    await arrive();
    expect(result.current.activeSavedAddress).toBeNull();
    expect(await sent(result)).toMatchObject({ fullName: "Typed Name", phone: account.phoneE164, address1: "" });
    act(() => result.current.chooseSavedAddress("gift"));
    await boxIsSent(result, giftFields);
  });

  it("an address the shopper chose is not replaced by the one given for this bag", async () => {
    signIn(account);
    state.addresses = [saved("ae", "AE", true), { ...gift, isDefaultShipping: false }];
    const { result, rerender } = open();
    await waitFor(() => expect(result.current.activeAddressId).toBe("ae"));
    act(() => result.current.chooseSavedAddress("gift"));
    state.session = bag;
    rerender();
    await settle();
    await boxIsSent(result, giftFields);
  });

  it("the only saved address has no country: empty address, name and phone from the account", async () => {
    signIn(account);
    state.addresses = [{ ...gift, countryCode: null }];
    const { result } = open();
    await settle();
    expect(result.current.addressChoices).toEqual([]);
    expect(result.current.activeSavedAddress).toBeNull();
    expect(await sent(result)).toMatchObject({ fullName: "Account Name", phone: account.phoneE164, address1: "", address2: "", city: "" });
  });
});

/** Point 785: a saved address the form would not take opens its fields, with what to correct. */
describe("a saved address that is not complete", () => {
  const signedIn = { id: "u1", email: "a@example.com", fullName: "Account Name", phoneE164: "+971500000001" };
  const page = () => {
    document.body.innerHTML = '<form id="checkout-form"><input name="delCity" required><input name="billCity" required></form>';
    return document.querySelector<HTMLInputElement>('[name="delCity"]')!;
  };

  it.each([
    ["city", { city: "" }],
    ["phone", { phoneE164: "+97150" }],
    ["name", { fullName: "", firstName: null }],
  ])("without a %s: the fields are open, filled with the rest, and it stays the chosen one", async (what, lacks) => {
    useAuthStore.setState({ user: what === "name" ? { ...signedIn, fullName: "" } : signedIn, isAuthenticated: true } as never);
    state.addresses = [saved("whole", "AE", true), { ...saved("part", "AE"), ...lacks }];
    const { result } = open();
    await waitFor(() => expect(result.current.activeAddressId).toBe("whole"));
    expect(result.current.addressToCorrect).toBeNull();
    expect(result.current.activeSavedAddress).not.toBeNull();
    act(() => result.current.chooseSavedAddress("part"));
    expect(result.current).toMatchObject({ activeAddressId: "part", addressToCorrect: "part", activeSavedAddress: null });
    expect(result.current.shipping.address1).toBe("Street part");
    act(() => result.current.chooseSavedAddress("whole"));
    expect(result.current.addressToCorrect).toBeNull();
  });

  it("filled in by itself: says what is missing in the delivery only, stays chosen while it is corrected, and the message goes", async () => {
    useAuthStore.setState({ user: signedIn, isAuthenticated: true } as never);
    state.addresses = [{ ...saved("part", "AE", true), city: "" }];
    const city = page();
    const { result } = open();
    await waitFor(() => expect(Object.keys(result.current.fieldErrors)).toEqual(["delCity"]));
    act(() => city.focus());
    city.value = "Ajman";
    act(() => result.current.bindShipping("city").onChange({ target: { value: "Ajman" } } as never));
    expect(result.current.fieldErrors).toEqual({});
    expect(result.current).toMatchObject({ activeAddressId: "part", activeSavedAddress: null });
    expect(result.current.shipping).toMatchObject({ address1: "Street part", city: "Ajman" });
    document.body.innerHTML = "";
  });

  it("the messages of one address do not stay for a new one", async () => {
    useAuthStore.setState({ user: signedIn, isAuthenticated: true } as never);
    state.addresses = [{ ...saved("part", "AE", true), city: "" }];
    page();
    const { result } = open();
    await waitFor(() => expect(result.current.fieldErrors).toHaveProperty("delCity"));
    act(() => result.current.chooseSavedAddress("new"));
    expect(result.current.fieldErrors).toEqual({});
    document.body.innerHTML = "";
  });
});
