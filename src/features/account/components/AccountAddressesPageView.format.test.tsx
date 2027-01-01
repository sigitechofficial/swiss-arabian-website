import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { toRegionSet } from "../utils/addressRegions";
import { AccountAddressesPageView } from "./AccountAddressesPageView";

/** The account address book asks a country's own address fields, as the checkout does. */
const state = vi.hoisted(() => ({
  marketCountry: "SA",
  addresses: [] as unknown[],
  create: vi.fn(async (_dto: unknown) => ({})),
  update: vi.fn(async (_input: unknown) => ({})),
  sets: {} as Record<string, unknown>,
}));
vi.mock("../hooks/useCustomerAddresses", () => {
  const mutation = (unwrap: unknown) => ({ unwrap, isPending: false });
  return {
    useCustomerAddresses: () => ({
      list: { data: state.addresses, isPending: false, isError: false },
      create: mutation(state.create),
      update: mutation(state.update),
      remove: mutation(vi.fn()),
      setDefault: mutation(vi.fn()),
    }),
  };
});
vi.mock("../api/customerAccount.service", () => ({ listCustomerPhones: async () => [] }));
vi.mock("../hooks/useRegionSet", () => ({ useRegionSet: (code?: string) => state.sets[code ?? ""] ?? null }));
vi.mock("../hooks/useAddressCountries", () => ({
  useAddressCountries: () => ({ marketCountry: state.marketCountry, options: [{ code: state.marketCountry, name: "Here" }, { code: "AE", name: "Emirates" }] }),
}));
vi.mock("@/providers/MarketProvider", () => ({
  useMarket: () => ({ catalogContext: { zoneCode: "Z", countryCode: state.marketCountry }, regionOptions: [] }),
  useOptionalMarket: () => null,
}));
vi.mock("./AccountPageShell", () => ({ AccountPageShell: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("./AccountPageTitle", () => ({ AccountPageTitle: () => null }));

state.sets.SA = toRegionSet({
  countryCode: "SA",
  kind: "REGION",
  regions: [{ name: "Makkah", areas: ["Jeddah", "Taif"] }, { name: "Riyadh", areas: ["Riyadh"] }],
  format: {
    fields: [
      { key: "city", required: true },
      { key: "district", required: true },
      { key: "street", required: true },
      { key: "building", required: true },
      { key: "flat" },
      { key: "postalCode", required: true },
      { key: "shortAddress" },
    ],
  },
});
state.sets.US = toRegionSet({ countryCode: "US", kind: "STATE", regions: [{ name: "New York" }] });
state.sets.AE = toRegionSet({ countryCode: "AE", kind: "EMIRATE", regions: [{ name: "Dubai" }] });

const open = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AccountAddressesPageView />
    </QueryClientProvider>,
  ).container;
const input = (root: HTMLElement, name: string) => root.querySelector<HTMLInputElement>(`input[name="${name}"]`);
const type = (root: HTMLElement, name: string, value: string) => fireEvent.change(input(root, name)!, { target: { value } });
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save address" }));
const home = {
  id: "a1",
  firstName: "A",
  lastName: "B",
  countryCode: "SA",
  province: "Makkah",
  city: "Jeddah",
  postalCode: "23323",
  address1: "District Al Hamra, King Fahd Road",
  address2: "Building 8228, Flat 5, Short address JHAA8228",
  phoneE164: null,
  isDefaultShipping: true,
  isDefaultBilling: true,
};

beforeEach(() => {
  Object.assign(state, { marketCountry: "SA", addresses: [] });
  state.create.mockClear();
  state.update.mockClear();
});

describe("address book: a country's own address fields", () => {
  it("a new Saudi address: says what is missing or wrong, and saves nothing", async () => {
    const root = open();
    fireEvent.click(screen.getByRole("button", { name: "+ Add an address" }));
    expect(input(root, "address1")).toBeNull();
    type(root, "part-building", "82");
    type(root, "postalCode", "123");
    save();
    expect(await screen.findByText("District is required")).toBeInTheDocument();
    expect(screen.getByText("Region is required")).toBeInTheDocument();
    expect(screen.getByText("Building / house isn’t valid. Example: 8228")).toBeInTheDocument();
    expect(screen.getByText("Postal code isn’t valid. Example: 12345")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("City is required")).toBeInTheDocument());
    expect(state.create).not.toHaveBeenCalled();
    type(root, "part-building", "٨٢٢٨");
    expect(screen.queryByText("Building / house isn’t valid. Example: 8228")).not.toBeInTheDocument();
  });

  it("a saved Saudi address opens in those fields, and saves as the same lines", async () => {
    state.addresses = [home];
    const root = open();
    fireEvent.click(screen.getByRole("button", { name: /^Edit/ }));
    expect(input(root, "part-district")).toHaveValue("Al Hamra");
    expect(input(root, "part-street")).toHaveValue("King Fahd Road");
    expect(input(root, "part-shortAddress")).toHaveValue("JHAA8228");
    expect([...(input(root, "city")?.list?.options ?? [])].map((option) => option.value)).toEqual(["Jeddah", "Taif"]);
    type(root, "part-flat", "6");
    save();
    await waitFor(() => expect(state.update).toHaveBeenCalled());
    expect(state.update.mock.calls[0]![0]).toMatchObject({
      addressId: "a1",
      dto: {
        address1: "District Al Hamra, King Fahd Road",
        address2: "Building 8228, Flat 6, Short address JHAA8228",
        city: "Jeddah",
        province: "Makkah",
        postalCode: "23323",
      },
    });
  });

  it("a saved address that does not read into the fields keeps its two lines", () => {
    state.addresses = [{ ...home, address2: "behind the mosque" }];
    const root = open();
    fireEvent.click(screen.getByRole("button", { name: /^Edit/ }));
    expect(input(root, "part-district")).toBeNull();
    expect(input(root, "address2")).toHaveValue("behind the mosque");
  });

  it("another country: its own form, without the block or district of the one before", async () => {
    state.addresses = [home];
    const root = open();
    fireEvent.click(screen.getByRole("button", { name: /^Edit/ }));
    fireEvent.click(screen.getByRole("combobox", { name: "Country" }));
    fireEvent.click(await screen.findByRole("option", { name: "Emirates" }));
    await waitFor(() => expect(input(root, "part-district")).toBeNull());
    expect(input(root, "address2")).toHaveValue("");
    expect(input(root, "city")).toHaveValue("");
  });

  it("the US needs its state and ZIP code; the UAE is asked as before", async () => {
    state.marketCountry = "US";
    const root = open();
    fireEvent.click(screen.getByRole("button", { name: "+ Add an address" }));
    save();
    expect(await screen.findByText("ZIP code is required")).toBeInTheDocument();
    expect(screen.getByText("State is required")).toBeInTheDocument();
    expect(input(root, "address2")).not.toBeNull();
  });

  it("the UAE still saves without a region", async () => {
    state.addresses = [{ ...home, countryCode: "AE", province: null, postalCode: null, city: "Dubai", address1: "1 Rose Street", address2: null }];
    open();
    fireEvent.click(screen.getByRole("button", { name: /^Edit/ }));
    save();
    await waitFor(() => expect(state.update).toHaveBeenCalled());
  });
});
