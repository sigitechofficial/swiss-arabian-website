import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// QA-117 + tester (Sapil had it, SA too): in a group of several pieces, the first pick must not swap
// the card's add button for a new stepper, or focus falls to <body> and the page jumps.
const state = vi.hoisted(() => ({ count: 0 }));
const product = {
  productId: "m1",
  variantId: null,
  sku: "M1",
  slug: null,
  title: "Mini One",
  image: null,
  price: null,
  amount: "50",
  inStock: true,
};
const group = {
  id: "minis",
  name: "Minis",
  requiredQuantity: 3,
  selectionMode: "many" as const,
  products: [product],
};

vi.mock("../hooks/useOfferShop", async () => {
  const actual = await vi.importActual<typeof import("../hooks/useOfferShop")>(
    "../hooks/useOfferShop",
  );
  const { withSharedOfferState } = await import("../test/offerShopMock");
  return {
    useOfferProductPrice: () => ({ text: null }),
    useOfferShop: () =>
      withSharedOfferState(actual.offerTrayPlaces, {
        status: "ready",
        addFailed: false,
        shop: {
          available: true,
          offer: {
            campaignCode: "MINIS",
            badge: "Save 15%",
            publicTitle: "Any 3 minis",
            benefitSummary: "",
            qualificationSummary: "",
          },
          groups: [group],
          copy: {
            add: "Add bundle to bag",
            choose: "Choose",
            remove: "Remove",
            replace: "Replace",
            tray: "Your bundle",
            before: "",
            saving: "",
            total: "",
            search: "",
          },
        },
        selections: state.count
          ? [{ groupId: "minis", sku: "M1", quantity: state.count }]
          : [],
        productsBySku: new Map([["minis:M1", product]]),
        currency: "AED",
        choose: () => {
          state.count += 1;
        },
        removeSelection: () => {
          state.count -= 1;
        },
        addSelected: vi.fn(),
        groupFilled: () => state.count >= 3,
        groupHave: () => state.count,
        bagFilled: () => 0,
        openBag: vi.fn(),
        unfilled: state.count >= 3 ? [] : [group],
        activeId: "minis",
        ready: false,
        subtotal: null,
        savingRows: [],
        total: null,
        preview: null,
        pending: false,
        pickedCount: () => state.count,
      }),
  };
});
vi.mock("@/components/ui/Toaster", () => ({
  useFailureToast: () => undefined,
  toast: vi.fn(),
}));

import { OfferShop } from "./OfferShop";

describe("the add button in a group of several pieces", () => {
  afterEach(() => {
    cleanup();
    state.count = 0;
  });

  it("stays the same element (and keeps focus) when it becomes the stepper's +", () => {
    const { rerender } = render(<OfferShop code="MINIS" />);
    const add = screen
      .getAllByRole("button")
      .find((button) => /add to bundle/i.test(button.textContent ?? ""))!;
    add.focus();
    act(() => {
      fireEvent.click(add);
    });
    rerender(<OfferShop code="MINIS" />);
    expect(add.isConnected).toBe(true);
    expect(document.activeElement).toBe(add);
    expect(add.getAttribute("aria-label")).toMatch(/Add one more/);
    expect(screen.getByText(/In bundle ×1/)).toBeTruthy();

    // The pick that fills the group: the "+" stays focused, aria-disabled (not disabled).
    for (const _ of [2, 3]) {
      act(() => {
        fireEvent.click(add);
      });
      rerender(<OfferShop code="MINIS" />);
    }
    expect(state.count).toBe(3);
    expect(document.activeElement).toBe(add);
    expect(add.hasAttribute("disabled")).toBe(false);
    expect(add.getAttribute("aria-disabled")).toBe("true");
    act(() => {
      fireEvent.click(add);
    });
    expect(state.count).toBe(3);
  });
});
