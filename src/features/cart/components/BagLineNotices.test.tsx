import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ remove: vi.fn(), toast: vi.fn() }));
vi.mock("@/features/cart/api/cart.service", () => ({ removeCartItem: api.remove }));
vi.mock("@/components/ui/Toaster", () => ({ toast: api.toast }));

import { useCartStore, type CartLine } from "@/stores/useCartStore";
import { BagLineNotices } from "./BagLineNotices";

const line = (id: string, over: Partial<CartLine> = {}): CartLine => ({
  cartItemId: id,
  variantId: `v-${id}`,
  slug: id,
  title: `Perfume ${id}`,
  unitPrice: 10,
  currency: "AED",
  quantity: 1,
  ...over,
});
const held = (id: string, heldReason?: string, over: Partial<CartLine> = {}) =>
  line(id, { isSellable: false, heldStatus: "UNAVAILABLE", heldReason, ...over });
const bag = (unavailableLines: CartLine[], lines: CartLine[] = [line("ok")]) =>
  act(() => useCartStore.setState({ cartId: "bag-1", lines, unavailableLines }));

describe("what the bag says about single items (821, 828)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    bag([]);
  });
  afterEach(cleanup);

  it("names every item left out, each with its own reason", () => {
    bag([held("a", "OUT_OF_STOCK"), held("b", "NO_LONGER_SOLD"), held("c", "NOT_IN_MARKET"), held("d", "UNAVAILABLE")]);
    render(<BagLineNotices />);
    const rows = screen.getAllByRole("listitem").map((row) => row.textContent);
    expect(rows[0]).toContain("Perfume aOut of stock");
    expect(rows[1]).toContain("Perfume bNo longer sold");
    expect(rows[2]).toContain("Perfume cUnavailable in your market");
    expect(rows[3]).toContain("Perfume dUnavailable");
  });

  it("two products that share one SKU are two rows, told apart by their line", () => {
    bag([held("a", "OUT_OF_STOCK", { variantId: "same" }), held("b", "NO_LONGER_SOLD", { variantId: "same" })]);
    render(<BagLineNotices />);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("an older server sends no reason: its state is shown, never a code", () => {
    bag([held("a", undefined, { heldStatus: "OUT_OF_STOCK" }), held("b", "SOMETHING_NEW")]);
    const { container } = render(<BagLineNotices />);
    expect(container.textContent).toContain("Out of stock");
    expect(container.textContent).not.toMatch(/OUT_OF_STOCK|SOMETHING_NEW/);
  });

  it("does not promise the return of items that don't come back", () => {
    bag([held("a", "NO_LONGER_SOLD")]);
    const { container } = render(<BagLineNotices />);
    expect(container.textContent).not.toContain("return to your bag");
    bag([held("a", "NO_LONGER_SOLD"), held("b", "OUT_OF_STOCK")]);
    expect(container.textContent).not.toContain("return to your bag");
    bag([held("b", "OUT_OF_STOCK")]);
    expect(container.textContent).toContain("return to your bag");
  });

  it("with nothing to say it stands out of the line, so the cards around it keep one gap", () => {
    const { container } = render(<BagLineNotices />);
    expect(container.querySelector("[data-bag-notices]")).toHaveClass("absolute");
    bag([held("a", "OUT_OF_STOCK")]);
    expect(container.querySelector("[data-bag-notices]")).not.toHaveClass("absolute");
  });

  it("goes as soon as the bag has no such item, with the room it took", () => {
    bag([held("a", "OUT_OF_STOCK")]);
    const { container } = render(<BagLineNotices className="mb-6" />);
    bag([]);
    expect(container.textContent).toBe("");
    expect(container.querySelector(".mb-6")).toBeNull();
  });

  it("Remove takes the line out, says so, and hands the focus to the next one, then to this place", async () => {
    bag([held("a", "OUT_OF_STOCK"), held("b", "OUT_OF_STOCK")]);
    useCartStore.setState({ setCartFromApi: ((rest: unknown) => bag(rest as CartLine[])) as never });
    const { container } = render(<BagLineNotices />);
    api.remove.mockResolvedValueOnce([held("b", "OUT_OF_STOCK")]).mockResolvedValueOnce([]);
    fireEvent.click(screen.getByRole("button", { name: "Remove Perfume a" }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove Perfume b" })));
    expect(api.remove).toHaveBeenCalledWith({ cartId: "bag-1", cartItemId: "a" });
    expect(api.toast).toHaveBeenCalledWith(expect.stringContaining("Perfume a"), "success");
    fireEvent.click(screen.getByRole("button", { name: "Remove Perfume b" }));
    await waitFor(() => expect(document.activeElement).toBe(container.querySelector("[data-bag-notices]")));
  });

  it("closing a note hands the focus to the next notice", async () => {
    bag([held("b", "OUT_OF_STOCK")], [line("a", { quantity: 3, askedQuantity: 5 })]);
    render(<BagLineNotices />);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove Perfume b" })));
  });

  it("a note closed in another tab closes here too", () => {
    bag([], [line("a", { quantity: 3, askedQuantity: 5 })]);
    render(<BagLineNotices />);
    localStorage.setItem("bag-lowered-notes-closed", "a:5:3");
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: "bag-lowered-notes-closed" })));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("says what a quantity was changed to, until it is closed; a new lowering speaks again", () => {
    bag([], [line("a", { quantity: 3, askedQuantity: 5 })]);
    render(<BagLineNotices />);
    expect(screen.getByRole("status").textContent).toBe("Perfume a: we changed 5 to 3, because fewer are left.");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("status")).toBeNull();
    // Another tab writes its own bag to the storage: the note stays closed.
    act(() => useCartStore.setState({ lines: [line("a", { quantity: 3, askedQuantity: 5 })] }));
    expect(screen.queryByRole("status")).toBeNull();
    act(() => useCartStore.setState({ lines: [line("a", { quantity: 2, askedQuantity: 5 })] }));
    expect(screen.getByRole("status").textContent).toContain("changed 5 to 2");
  });
});
