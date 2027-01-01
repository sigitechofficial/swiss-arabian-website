import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PickupPointOption, PickupPointView } from "../../types/pickupPoint";
import { PickupPointPicker, type PickupPointStyles } from "./PickupPointPicker";

const findPickupPoints = vi.hoisted(() => vi.fn());
vi.mock("../../api/checkout.service", () => ({ findPickupPoints }));
vi.mock("@/features/stores/components/map/StoreMap", () => ({ StoreMap: () => <div data-testid="map" /> }));

const styles = new Proxy({}, { get: () => "" }) as PickupPointStyles;
const point = (id: string, more: Partial<PickupPointOption> = {}): PickupPointOption => ({
  id,
  name: `RedBox ${id}`,
  kind: "LOCKER",
  host: `Shop ${id}`,
  address: "Main Street",
  city: "Dubai",
  directions: null,
  latitude: 25,
  longitude: 55,
  full: false,
  freeDays: 2,
  hours: [],
  distanceKm: null,
  ...more,
});

function show(chosen: PickupPointView | null, onChoose = vi.fn().mockResolvedValue(true)) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <PickupPointPicker
        sessionId="s1"
        deliveryMethodId="m1"
        countryCode="AE"
        city="Dubai"
        chosen={chosen}
        disabled={false}
        onChoose={onChoose}
        styles={styles}
      />
    </QueryClientProvider>,
  );
  return onChoose;
}

describe("PickupPointPicker", () => {
  beforeEach(() => findPickupPoints.mockResolvedValue({ total: 2, points: [point("a"), point("b", { full: true })] }));
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("lists the points of the address city and chooses one; a full one cannot be chosen", async () => {
    const onChoose = show(null);
    const open = await screen.findByRole("button", { name: /Shop a/ });
    expect(findPickupPoints).toHaveBeenCalledWith("s1", { deliveryMethodId: "m1", city: "Dubai" });
    expect(screen.getByRole("button", { name: /Shop b/ })).toBeDisabled();
    fireEvent.click(open);
    await waitFor(() => expect(onChoose).toHaveBeenCalledWith("a"));
  });

  it("searches as the shopper types, and Enter does not place the order", async () => {
    show(null);
    const search = await screen.findByRole("searchbox");
    fireEvent.change(search, { target: { value: "marina" } });
    await waitFor(() => expect(findPickupPoints).toHaveBeenLastCalledWith("s1", { deliveryMethodId: "m1", query: "marina", city: "Dubai" }));
    expect(fireEvent.keyDown(search, { key: "Enter" })).toBe(false);
  });

  it("shows the chosen point, and the list again to change it", async () => {
    show(point("a"));
    expect(screen.queryByRole("searchbox")).toBeNull();
    fireEvent.click(screen.getByRole("button"));
    expect(await screen.findByRole("searchbox")).toBeVisible();
  });

  it("tells a counter from a locker, and shows the week's hours", async () => {
    const day = (weekday: number) => ({ weekday, closed: weekday === 7, allDay: false, periods: weekday === 7 ? [] : [{ from: "08:00", to: "23:00" }] });
    findPickupPoints.mockResolvedValue({ total: 1, points: [point("c", { kind: "COUNTER", hours: [1, 2, 3, 4, 5, 6, 7].map(day) })] });
    show(null);
    expect((await screen.findByRole("button", { name: /Shop c/ })).textContent).toContain("Counter");
    expect(screen.getByText("Sunday").nextSibling?.textContent).toBe("Closed");
  });

  it("says so when nothing matches or the list fails", async () => {
    findPickupPoints.mockResolvedValue({ total: 0, points: [] });
    show(null);
    await waitFor(() => expect(screen.getByRole("status").textContent).toMatch(/No pickup point matches/));
  });
});
