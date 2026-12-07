import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NO_FREE_DELIVERY, type BagFreeDelivery } from "@/features/promotions/types/promotions";
import { formatSapilPrice } from "../shared/money";
import { toFreeDelivery } from "./bagData";
import { SapilBagDrawerView } from "./SapilBagDrawerView";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const money = (amount: number | null | undefined, currency: string | null | undefined) =>
  formatSapilPrice(amount ?? 0, currency, "en");

describe("free delivery (UAE-G449: the bag quote decides)", () => {
  const methodProgress: BagFreeDelivery = {
    state: "IN_PROGRESS",
    source: "METHOD_THRESHOLD",
    campaignCode: null,
    method: { code: "standard", name: "Standard delivery" },
    currencyCode: "AED",
    threshold: 150,
    spent: 128,
    remaining: 22,
    // The server's whole percent; the card shows it as sent.
    progressPercent: 85,
  };

  it("shows the server's progress, named after the method, without comparing anything", () => {
    expect(toFreeDelivery({ empty: false, bag: methodProgress, start: null, currency: "AED", money })).toEqual({
      state: "progress",
      remaining: "AED 22",
      threshold: "AED 150",
      percent: 85,
      method: "Standard delivery",
    });
  });

  it("never calls delivery free from the market line when the quote says otherwise", () => {
    // The bag pays 128 after its coupon; the raw subtotal 160 is over the market's 150.
    const card = toFreeDelivery({
      empty: false,
      bag: methodProgress,
      start: { threshold: 150, methodName: "Standard delivery" },
      currency: "AED",
      money,
    });
    expect(card?.state).toBe("progress");
  });

  it("unlocks only when the server says so, and names the offer or the method", () => {
    expect(
      toFreeDelivery({ empty: false, bag: { ...NO_FREE_DELIVERY, state: "UNLOCKED", source: "PROMOTION", progressPercent: 100 }, start: null, currency: "AED", money }),
    ).toEqual({ state: "unlocked", method: null });
    expect(toFreeDelivery({ empty: false, bag: NO_FREE_DELIVERY, start: null, currency: "AED", money })).toBeNull();
  });

  it("invites an empty bag with the market's standard method line", () => {
    expect(
      toFreeDelivery({ empty: true, bag: NO_FREE_DELIVERY, start: { threshold: 100, methodName: "Standard delivery" }, currency: "AED", money }),
    ).toEqual({ state: "start", threshold: "AED 100", method: "Standard delivery" });
  });
});

describe("SapilBagDrawerView", () => {
  const props = {
    open: true,
    onClose: vi.fn(),
    freeDelivery: { state: "progress" as const, remaining: "AED 37", threshold: "AED 100", percent: 63, method: null },
    onQuantityChange: vi.fn(),
    onRemove: vi.fn(),
    subtotal: "AED 63",
    delivery: "At checkout",
    total: "AED 63",
    checkoutHref: "/checkout",
    shopHref: "/products",
  };

  it("shows the empty bag with a way to the shop", () => {
    render(<SapilBagDrawerView {...props} count={0} lines={[]} freeDelivery={{ state: "start", threshold: "AED 100", method: null }} />);
    expect(screen.getByRole("dialog", { name: "Your bag" })).toBeTruthy();
    expect(screen.getByText("Your bag is empty.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Shop all perfume" }).getAttribute("href")).toBe("/products");
    expect(screen.queryByRole("link", { name: "Checkout" })).toBeNull();
  });

  it("lists lines with quantity, remove, totals and free-delivery progress", () => {
    render(
      <SapilBagDrawerView
        {...props}
        count={2}
        lines={[{ key: "l1", name: "Berry Crush", href: "/products/berry-crush", detail: "AED 63", quantity: 2, total: "AED 126", tags: [{ text: "20% off", strong: true }] }]}
      />,
    );
    expect(screen.getByText("Add AED 37 for free delivery")).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("63");
    expect(screen.getByText("20% off")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Increase Berry Crush" }));
    expect(props.onQuantityChange).toHaveBeenCalledWith("l1", 3);
    fireEvent.click(screen.getByRole("button", { name: "Remove Berry Crush" }));
    expect(props.onRemove).toHaveBeenCalledWith("l1");
    expect(screen.getByRole("link", { name: "Checkout" }).getAttribute("href")).toBe("/checkout");
  });

  it("holds checkout while the bag is syncing", () => {
    render(<SapilBagDrawerView {...props} count={1} syncing checkoutBlocked lines={[{ key: "l1", name: "A", href: "#", detail: "", quantity: 1, total: "AED 1" }]} />);
    const link = screen.getByRole("link", { name: "Updating bag…" });
    expect(link.getAttribute("aria-disabled")).toBe("true");
  });
});
