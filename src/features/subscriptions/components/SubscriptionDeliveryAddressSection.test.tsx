import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SubscriptionDeliveryAddressSection } from "./SubscriptionDeliveryAddressSection";

const apiGet = vi.hoisted(() => vi.fn());
const apiPut = vi.hoisted(() => vi.fn());

const toastSuccess = vi.hoisted(() => vi.fn());
vi.mock("@/components/ui/Toaster", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui/Toaster")>()),
  toastSuccess,
}));
vi.mock("@/lib/api/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: vi.fn(),
  apiPut: (...args: unknown[]) => apiPut(...args),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/account/subscription/sub-1",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

const office = {
  id: "addr-office",
  fullName: "Eman Office",
  line1: "Office 1204",
  line2: null,
  city: "Business Bay",
  province: "Dubai",
  countryCode: "AE",
  phone: "+971501234576",
  isDefault: false,
};
const villa = { ...office, id: "addr-villa", fullName: "Eman Home", line1: "Villa 7", city: "Dubai", phone: "+971501234575" };

function renderSection(props: Partial<Parameters<typeof SubscriptionDeliveryAddressSection>[0]> = {}) {
  const onChanged = vi.fn(async () => undefined);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <SubscriptionDeliveryAddressSection
        subscriptionId="sub-1"
        zoneCode="URD1"
        current={<address>Office 1204</address>}
        canChange
        nextBoxDate="30 Dec 2026"
        onChanged={onChanged}
        {...props}
      />
    </QueryClientProvider>,
  );
  return { onChanged };
}

describe("subscription delivery address", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPut.mockReset();
  });
  afterEach(cleanup);

  it("sends upcoming boxes to another saved address in the market's country", async () => {
    apiGet.mockResolvedValue({ currentAddressId: "addr-office", items: [office, villa] });
    apiPut.mockResolvedValue({});
    const { onChanged } = renderSection();

    fireEvent.click(screen.getByRole("button", { name: "Change" }));
    expect(await screen.findByRole("radio", { name: /Eman Home/ })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Eman Office/ })).toBeChecked();
    expect(screen.getByText("Current")).toBeInTheDocument();
    // When it applies, by date, and that a box already being prepared keeps its address.
    expect(screen.getByText(/applies from your next box on 30 Dec 2026/)).toBeInTheDocument();
    // Nothing to save until another address is chosen.
    expect(screen.getByRole("button", { name: "Use this address" })).toBeDisabled();

    fireEvent.click(screen.getByRole("radio", { name: /Eman Home/ }));
    fireEvent.click(screen.getByRole("button", { name: "Use this address" }));

    await waitFor(() =>
      expect(apiPut).toHaveBeenCalledWith("/storefront/subscriptions/sub-1/address", {
        zoneCode: "URD1",
        customerAddressId: "addr-villa",
      }),
    );
    expect(onChanged).toHaveBeenCalled();
    // U115: a success toast says it's done; the card shows the new address.
    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith(expect.stringContaining("your upcoming boxes will go to this address")));
  });

  it("points to the address book when there is no other address to choose", async () => {
    apiGet.mockResolvedValue({ currentAddressId: "addr-office", items: [office] });
    renderSection();
    fireEvent.click(screen.getByRole("button", { name: "Change" }));
    expect(await screen.findByText(/no other saved address in this country/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Use this address" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add a new address" })).toHaveAttribute("href", expect.stringContaining("/account/addresses"));
  });

  it("offers no change when the plan doesn't allow it (cancelled)", () => {
    renderSection({ canChange: false });
    expect(screen.queryByRole("button", { name: "Change" })).not.toBeInTheDocument();
    expect(apiGet).not.toHaveBeenCalled();
  });
});
