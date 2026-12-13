import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadSapilMessages } from "../../i18n/load";
import { SapilCopyProvider } from "../../i18n/SapilCopy";

const state = vi.hoisted(() => ({
  review: null as null | Record<string, unknown>,
  card: null as null | Record<string, unknown>,
  offer: null as null | Record<string, unknown>,
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/review/tok",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock("@/features/reviews/hooks/useReviewRequest", () => ({
  useReviewRequest: () => state.review,
  useReviewRequestCard: () => state.card,
}));
vi.mock("@/features/promotions/hooks/useOfferShop", async () => {
  const actual = await vi.importActual<
    typeof import("@/features/promotions/hooks/useOfferShop")
  >("@/features/promotions/hooks/useOfferShop");
  const { withSharedOfferState } =
    await import("@/features/promotions/test/offerShopMock");
  return {
    ...actual,
    useOfferShop: () =>
      withSharedOfferState(actual.offerTrayPlaces, state.offer as never),
    moneyNumber: (v: string | null) => (v == null ? null : Number(v)),
  };
});
vi.mock("@/features/markets/hooks/useMarketTimeZone", () => ({
  useMarketTimeZone: () => "Asia/Dubai",
}));

import { SapilReviewRequestPage } from "./SapilReviewRequestPage";
import { SapilOfferPage } from "./SapilOfferPage";
import { aed } from "@/test/money";

// Prices by the real display rule, without a discovery request (D56: each price asks for itself).
vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => import("@/test/displayPriceMock"));

async function renderSapil(node: React.ReactNode) {
  const messages = await loadSapilMessages("en");
  return render(
    <SapilCopyProvider messages={messages}>{node}</SapilCopyProvider>,
  );
}

const reviewBase = {
  products: [],
  isLoading: false,
  errorKind: null,
  refetch: vi.fn(),
  wantsUnsubscribe: false,
  unsubscribed: false,
  unsubscribe: vi.fn(),
  initialRatingFor: () => 0,
};

beforeEach(() => {
  state.card = {
    rating: 0,
    setRating: vi.fn(),
    title: "",
    setTitle: vi.fn(),
    body: "",
    setBody: vi.fn(),
    name: "Ana",
    setName: vi.fn(),
    saving: false,
    posted: null,
    done: null,
    submit: vi.fn(),
  };
});

describe("SapilReviewRequestPage", () => {
  it("shows the order's products with a v9 star picker, in Sapil's wording", async () => {
    state.review = {
      ...reviewBase,
      data: {
        orderNumber: "SP-1",
        firstName: "Ana",
        displayName: "Ana",
        expired: false,
        expiresAt: "2026-12-13T00:00:00Z",
        unsubscribed: false,
        products: [],
      },
      products: [
        {
          productId: "a",
          name: "Berry Crush",
          slug: "berry-crush",
          image: null,
          review: null,
        },
      ],
    };
    await renderSapil(<SapilReviewRequestPage token="tok" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Thank you, Ana. How did they wear?",
    );
    expect(
      screen.getByRole("radiogroup", { name: "Your rating for Berry Crush" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    expect(screen.getByRole("link", { name: "Berry Crush" })).toHaveAttribute(
      "href",
      "/products/berry-crush",
    );
    expect(
      screen.getByRole("button", { name: "Stop review emails" }),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Swiss Arabian/i);
  });

  it("draws a dead link as a v9 state panel", async () => {
    state.review = { ...reviewBase, data: undefined, errorKind: "notFound" };
    await renderSapil(<SapilReviewRequestPage token="tok" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "This review link isn’t valid.",
    );
  });

  it("shows pastel skeletons while loading", async () => {
    state.review = { ...reviewBase, data: undefined, isLoading: true };
    await renderSapil(<SapilReviewRequestPage token="tok" />);
    expect(screen.getByLabelText("Loading your order…")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });
});

describe("SapilOfferPage", () => {
  const product = {
    productId: "A",
    variantId: null,
    sku: "A",
    slug: "a",
    title: "Berry Crush",
    image: null,
    price: null,
    amount: "50",
    inStock: true,
  };
  const group = {
    id: "g1",
    name: "For her",
    requiredQuantity: 1,
    selectionMode: "replace",
    products: [product],
  };
  const offerBase = {
    status: "ready",
    shop: {
      offer: {
        badge: "Save 20%",
        publicTitle: "",
        shortMessage: "",
        currencyCode: "AED",
      },
      groups: [group],
      copy: {},
    },
    selections: [],
    preview: null,
    productsBySku: new Map(),
    currency: "AED",
    adding: false,
    addFailed: false,
    choose: vi.fn(),
    removeSelection: vi.fn(),
    addSelected: vi.fn(),
    groupFilled: () => false,
    groupHave: (g: { inBag?: { filled: number } | null }) =>
      g.inBag?.filled ?? 0,
    bagFilled: (g: { inBag?: { filled: number } | null }) =>
      g.inBag?.filled ?? 0,
    openBag: vi.fn(),
    isSelected: () => false,
    pickedCount: () => 0,
    unfilled: [group],
    activeId: "g1",
    ready: false,
    subtotal: null,
    savings: null,
    savingRows: [],
    total: null,
  };

  it("draws the bundle builder in the v9 system", async () => {
    state.offer = offerBase;
    await renderSapil(<SapilOfferPage code="TRIO" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Build your bundle.",
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "For her" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add to bundle" })).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Add bundle to bag" }),
    ).toBeDisabled();
    // QA-108: what is left and what it unlocks, in pieces; never the admin's group names.
    expect(
      screen.getByText("Add 1 more to unlock: Save 20%"),
    ).toBeInTheDocument();
    expect(screen.getByText(`${aed("50")}`)).toBeInTheDocument();
  });

  it("shows one tray tile per piece a group needs (QA-104)", async () => {
    state.offer = {
      ...offerBase,
      shop: {
        ...offerBase.shop,
        groups: [{ ...group, requiredQuantity: 3, selectionMode: "many" }],
      },
      unfilled: [{ ...group, requiredQuantity: 3 }],
    };
    await renderSapil(<SapilOfferPage code="TRIO" />);
    expect(
      screen
        .getAllByRole("link", { name: /For her/ })
        .filter((link) => link.getAttribute("href") === "#offer-group-g1"),
    ).toHaveLength(3);
    expect(
      screen.getByText("Add 3 more to unlock: Save 20%"),
    ).toBeInTheDocument();
  });

  it("O1: a piece already in the bag fills its place, and an out-of-stock one asks for another", async () => {
    const minis = {
      ...group,
      requiredQuantity: 3,
      selectionMode: "many",
      inBag: {
        filled: 1,
        lines: [
          {
            sku: "M1",
            productId: "M1",
            name: "Mini One",
            imageUrl: null,
            quantity: 1,
            inStock: true,
          },
          {
            sku: "GONE",
            productId: "G",
            name: "Gone Mini",
            imageUrl: null,
            quantity: 1,
            inStock: false,
          },
        ],
      },
    };
    const openBag = vi.fn();
    state.offer = {
      ...offerBase,
      openBag,
      shop: { ...offerBase.shop, groups: [minis] },
      unfilled: [minis],
    };
    await renderSapil(<SapilOfferPage code="TRIO" />);
    const tile = screen.getByRole("button", { name: /Mini One, In your bag/ });
    expect(
      screen.getByText("Add 2 more to unlock: Save 20%"),
    ).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("link", { name: /For her/ })
        .filter((link) => link.getAttribute("href") === "#offer-group-g1"),
    ).toHaveLength(2);
    expect(
      screen.getByText(/Gone Mini in your bag is out of stock/),
    ).toBeInTheDocument();
    tile.click();
    expect(openBag).toHaveBeenCalled();
  });

  it("says when the offer does not run in the market", async () => {
    state.offer = { ...offerBase, status: "missing", shop: null };
    await renderSapil(<SapilOfferPage code="TRIO" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "This offer isn’t here.",
    );
    expect(
      screen.getByRole("link", { name: "Shop all fragrances" }),
    ).toHaveAttribute("href", "/products");
  });
});
