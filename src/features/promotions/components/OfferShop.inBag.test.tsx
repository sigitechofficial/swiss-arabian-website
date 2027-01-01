import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// O1: the offer page starts from the bag (Swiss Arabian).
const openBag = vi.hoisted(() => vi.fn());
const removeLine = vi.hoisted(() => vi.fn());
const setQuantity = vi.hoisted(() => vi.fn());
vi.mock("@/features/cart/hooks/useRemoveBagLine", () => ({
  useRemoveBagLine: () => removeLine,
  useSetBagLineQuantity: () => setQuantity,
}));
vi.mock("@/stores/useCartStore", () => ({
  useCartStore: (pick: (state: { lines: unknown[] }) => unknown) =>
    pick({ lines: [{ variantId: "M1", productId: "m1", quantity: 2, slug: "", title: "Mini One", unitPrice: 50, currency: "AED", remote: true }] }),
}));
const product = {
  productId: "m2",
  variantId: null,
  sku: "M2",
  slug: null,
  title: "Mini Two",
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
  inBag: {
    filled: 1,
    lines: [
      {
        sku: "M1",
        productId: "m1",
        name: "Mini One",
        imageUrl: null,
        quantity: 1,
        inStock: true,
      },
      {
        sku: "GONE",
        productId: "g",
        name: "Gone Mini",
        imageUrl: null,
        quantity: 1,
        inStock: false,
      },
    ],
  },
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
        selections: [],
        productsBySku: new Map([["minis:M2", product]]),
        currency: "AED",
        choose: vi.fn(),
        removeSelection: vi.fn(),
        addSelected: vi.fn(),
        groupFilled: () => false,
        groupHave: () => 1,
        bagFilled: () => 1,
        openBag,
        unfilled: [group],
        activeId: "minis",
        ready: false,
        subtotal: 150,
        savingRows: [],
        total: 150,
        preview: {
          includesBag: true,
          readyToAdd: false,
          message: "",
          yourTotal: "",
          beforeSavings: "",
          unavailable: [],
        },
        pending: false,
        pickedCount: () => 0,
      }),
  };
});
vi.mock("@/components/ui/Toaster", () => ({
  useFailureToast: () => undefined,
  toast: vi.fn(),
}));

import { OfferShop } from "./OfferShop";

describe("O1: the offer page starts from the bag (Swiss Arabian)", () => {
  afterEach(cleanup);

  it("shows the bag piece in its place, counts it, and opens the bag to change it", () => {
    const { container } = render(<OfferShop code="MINIS" />);
    expect(container.querySelector("[data-in-bag=M1]")).not.toBeNull();
    expect(
      screen.getByText("2 more to go"),
    ).toBeInTheDocument();
    // Two places are left to choose.
    expect(
      container.querySelectorAll('a[href="#offer-group-minis"]'),
    ).toHaveLength(2);
    // The amounts are the bag plus the picks.
    expect(screen.getByText("Your bag")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /Mini One, In your bag/ }),
    );
    expect(openBag).toHaveBeenCalledTimes(1);
  });

  it("takes a piece already in the bag out from its tile, so its place empties", () => {
    render(<OfferShop code="MINIS" />);
    fireEvent.click(screen.getByRole("button", { name: "Remove one Mini One" }));
    // Two in the bag, one place in the set: both go, or the place would still show it (owner, 2027-01-01).
    expect(removeLine).toHaveBeenCalledWith(expect.objectContaining({ variantId: "M1" }));
    expect(setQuantity).not.toHaveBeenCalled();
    // A bag piece with no line in the bag (here GONE) has no remove button.
    expect(screen.queryByRole("button", { name: "Remove one Gone Mini" })).toBeNull();
  });

  it("says when a bag piece is out of stock, without counting it", () => {
    render(<OfferShop code="MINIS" />);
    expect(
      screen.getByText(
        /Gone Mini in your bag is out of stock\. Choose another piece\./,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Gone Mini, In your bag/ }),
    ).toBeNull();
  });
});
