import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCartStore } from "@/stores/useCartStore";
import { useUiStore } from "@/stores/useUiStore";
import { AppliedCampaigns } from "./AppliedCampaigns";
import { GiftChoiceHost } from "./GiftChoiceHost";
import { GiftWithPurchase } from "./GiftWithPurchase";
import { useGiftChoiceStore } from "../giftChoiceStore";
import { MoneySummary } from "./MoneySummary";
import { HistoricalGiftNote } from "@/features/orders/components/HistoricalGiftNote";
import { matchGiftProduct } from "../hooks/useGiftCatalog";
import { awardedGiftLines, giftUnitPrice } from "../utils/giftWithPurchase";
import { readGiftAwards, readPromotionSnapshot, type PromotionSnapshotV1 } from "../types/promotions";
import { giftNotice, unavailableGiftName } from "../utils/giftWithPurchase";
import { englishTranslator } from "@/lib/i18n/messages";
import { aed, aedPattern } from "@/test/money";

const select = vi.hoisted(() => vi.fn());

vi.mock("../hooks/useGiftCatalog", async () => {
  const actual = await vi.importActual<
    typeof import("../hooks/useGiftCatalog")
  >("../hooks/useGiftCatalog");
  return {
    ...actual,
    useGiftCatalogMap: (lines: Array<string | { sku: string }>) => {
      const skus = lines.map((line) => (typeof line === "string" ? line : line.sku));
      const map = new Map();
      for (const sku of skus) {
        if (sku.startsWith("shopify:")) {
          map.set(sku, {
            title: "ROSE 01",
            imageUrl: "/rose.png",
            sku: "ROSE-01",
            price: 17,
            currency: "AED",
          });
        }
      }
      return map;
    },
  };
});

vi.mock("next/navigation", () => ({
  usePathname: () => "/cart",
}));

vi.mock("../hooks/useGiftChoice", () => ({
  useGiftChoice: () => ({
    select: { mutateAsync: select, isPending: false },
    cartId: "cart-1",
  }),
}));

function snapshot(partial: Partial<PromotionSnapshotV1>): PromotionSnapshotV1 {
  return {
    v: 1,
    computedAt: null,
    context: {
      brandCode: null,
      zoneCode: "UAE",
      currencyCode: "AED",
      salesChannelCode: null,
    },
    applied: [
      {
        kind: "AUTOMATIC",
        code: "EID_AUTO10",
        label: "Eid 10%",
        discountType: "PERCENTAGE",
        discountValue: "10",
        level: "ORDER",
        amount: "50.00",
      },
    ],
    lineAllocations: [],
    totals: { discountTotal: "50.00", amountPayable: "450.00" },
    rejected: [],
    ...partial,
  };
}

afterEach(() => {
  cleanup();
  select.mockReset();
  sessionStorage.clear();
  useGiftChoiceStore.setState({
    openCode: null,
    celebrate: false,
    flashing: false,
  });
  useCartStore.setState({ promotions: null, cartId: "cart-1", totals: null });
});

describe("gift with purchase", () => {
  it("maps a source sku to the catalog product", () => {
    const hit = matchGiftProduct(
      [
        {
          title: "ROSE 01",
          imageUrl: "/rose.png",
          sku: "803991",
        },
      ],
      "shopify:shopify_sapil_uae:803991",
    );
    expect(hit?.title).toBe("ROSE 01");
    expect(hit?.imageUrl).toBe("/rose.png");
  });

  it("renders an automatic gift", () => {
    render(
      <GiftWithPurchase
        selectable={false}
        currency="AED"
        snapshot={snapshot({
          gifts: [
            {
              type: "GIFT_WITH_PURCHASE",
              promotionCode: "GWP1",
              status: null,
              message: null,
              giftItems: [
                {
                  sku: "OUD-SAMPLE",
                  quantity: 1,
                  name: "Arabian Oud Sample",
                  imageUrl: null,
                },
              ],
              choices: [],
            },
          ],
        })}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Arabian Oud Sample" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Free")).toBeInTheDocument();
    // QA-127: the same parts as every surface: the "Free gift" pill and the quantity.
    expect(screen.getByText("Free gift")).toBeInTheDocument();
    expect(screen.getByText(/Qty\s*1/)).toBeInTheDocument();
    expect(screen.queryByText("Gift with purchase")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Remove" }),
    ).not.toBeInTheDocument();
  });

  it("renders the catalog product instead of a source sku", () => {
    const sourceSku = "shopify:shopify_sapil_uae:803991";
    const promo = snapshot({
      gifts: [
        {
          type: "GIFT_WITH_PURCHASE",
          promotionCode: "GWP1",
          status: null,
          message: null,
          giftItems: [
            { sku: sourceSku, quantity: 1, name: null, imageUrl: null },
          ],
          choices: [],
        },
      ],
    });
    render(
      <GiftWithPurchase currency="AED" snapshot={promo} selectable={false} />,
    );
    expect(
      screen.getByRole("heading", { name: "Rose 01" }),
    ).toBeInTheDocument();
    expect(document.querySelector("article img")?.getAttribute("src")).toContain("url=%2Frose.png");
    expect(screen.getByText(`${aed("17.00")}`)).toBeInTheDocument();
    expect(screen.getByText("Free")).toBeInTheDocument();
    expect(screen.queryByText(sourceSku)).not.toBeInTheDocument();
    expect(promo.gifts?.[0]?.giftItems[0]?.sku).toBe(sourceSku);
    expect(promo.totals.discountTotal).toBe("50.00");
  });

  it("renders customer choice and sends the selected sku", async () => {
    const user = userEvent.setup();
    select.mockResolvedValue(undefined);
    const promo = snapshot({
      gifts: [
        {
          type: "CUSTOMER_CHOICE",
          promotionCode: "GWP-CHOICE",
          status: null,
          message: null,
          giftItems: [],
          choices: [
            {
              sku: "SAMPLE-A",
              quantity: 1,
              name: "Rose Sample",
              imageUrl: "/rose.jpg",
            },
          ],
        },
      ],
    });
    useCartStore.setState({ promotions: promo, cartId: "cart-1" });
    render(
      <>
        <GiftWithPurchase currency="AED" snapshot={promo} />
        <GiftChoiceHost />
      </>,
    );
    expect(screen.getByText("Choose your free gift")).toBeInTheDocument();
    // The collection pages' card: photo, name and what it costs the shopper; never the product code.
    const card = screen.getByText("Rose Sample").closest("li")!;
    expect(card.querySelector("img")?.getAttribute("src")).toContain("url=%2Frose.jpg");
    expect(card).toHaveTextContent("Free");
    expect(screen.queryByText("SAMPLE-A")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Select", description: "Rose Sample" }));
    expect(select).toHaveBeenCalledWith({
      sku: "SAMPLE-A",
      promotionCode: "GWP-CHOICE",
    });
  });

  it("leaves its waiting box out where the bag's offer rail asks for the gift (owner 2026-12-19)", () => {
    const promo = snapshot({
      gifts: [
        {
          type: "CUSTOMER_CHOICE",
          promotionCode: "GWP-CHOICE",
          status: null,
          message: null,
          giftItems: [],
          choices: [{ sku: "SAMPLE-A", quantity: 1, name: "Rose Sample", imageUrl: "/rose.jpg" }],
        },
      ],
    });
    useCartStore.setState({ promotions: promo, cartId: "cart-1" });
    const { container } = render(<GiftWithPurchase currency="AED" snapshot={promo} chooser={false} />);
    expect(screen.queryByText("A free gift is waiting")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Choose your free gift" })).not.toBeInTheDocument();
    // Not even an empty box: under the bag it would keep the last line's divider.
    expect(container).toBeEmptyDOMElement();
  });

  // Owner 2026-12-20 (SA dev checkout): a gift to choose drew the old cream box with a filled pill; every
  // surface now asks in the offer rail's gift row (circled icon, GIFT, "Choose your free gift").
  it("asks for a gift to choose in the gift row, never the old box", async () => {
    const promo = snapshot({
      gifts: [
        {
          type: "CUSTOMER_CHOICE",
          promotionCode: "GWP-CHOICE",
          status: null,
          message: null,
          giftItems: [],
          choices: [{ sku: "SAMPLE-A", quantity: 1, name: "Rose Sample", imageUrl: "/rose.jpg" }],
        },
      ],
    });
    useCartStore.setState({ promotions: promo, cartId: "cart-1" });
    const { container } = render(<GiftWithPurchase currency="AED" snapshot={promo} surface="drawer" />);
    const row = container.querySelector("[data-gift-goal]")!;
    expect(row).not.toBeNull();
    expect(row.querySelector(".rounded-full[aria-hidden=true]")).not.toBeNull();
    expect(row.textContent).toContain("A free gift is waiting");
    const choose = screen.getByRole("button", { name: "Choose your free gift" });
    expect(choose.className).not.toMatch(/bg-\[#8c4435\]/);
    await userEvent.click(choose);
    expect(useGiftChoiceStore.getState().openCode).toBe("GWP-CHOICE");
  });

  it("prices the gift at zero and leaves discount totals unchanged", () => {
    const promo = snapshot({
      gifts: [
        {
          type: "GIFT_WITH_PURCHASE",
          promotionCode: "GWP1",
          status: null,
          message: null,
          giftItems: [
            {
              sku: "SAMPLE",
              quantity: 1,
              name: "Sample Perfume",
              imageUrl: null,
            },
          ],
          choices: [],
        },
      ],
    });
    expect(giftUnitPrice()).toBe(0);
    expect(awardedGiftLines(promo)).toHaveLength(1);
    render(
      <>
        <AppliedCampaigns snapshot={promo} />
        <MoneySummary
          className="cart-totals"
          currency="AED"
          subtotal={500}
          discount={50}
          shipping={0}
          shippingDiscount={0}
          total={450}
          freeGifts={awardedGiftLines(promo).map((gift) => ({
            name: gift.name ?? gift.sku,
            quantity: gift.quantity,
          }))}
        />
      </>,
    );
    expect(screen.getAllByText(`−${aed("50.00")}`).length).toBeGreaterThan(0);
    expect(screen.getByText("Discount")).toBeInTheDocument();
    expect(screen.getByText("Eid 10%")).toBeInTheDocument();
    expect(screen.getByText(/Sample Perfume/)).toBeInTheDocument();
    expect(screen.getByText(aedPattern("0.00"))).toBeInTheDocument();
    expect(screen.getByText(`${aed("500.00")}`)).toBeInTheDocument();
    expect(screen.getByText(`${aed("450.00")}`)).toBeInTheDocument();
  });

  it("keeps the gift on the checkout snapshot", () => {
    const promo = snapshot({
      gifts: [
        {
          type: "GIFT_WITH_PURCHASE",
          promotionCode: "GWP1",
          status: null,
          message: null,
          giftItems: [
            {
              sku: "SAMPLE",
              quantity: 1,
              name: "Arabian Oud Sample",
              imageUrl: null,
            },
          ],
          choices: [],
        },
      ],
    });
    render(<GiftWithPurchase currency="AED" snapshot={promo} selectable={false} />);
    expect(
      screen.getByRole("heading", { name: "Arabian Oud Sample" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Select" }),
    ).not.toBeInTheDocument();
  });

  describe("checkout's Change gift (owner 2026-12-17: no hint where to change it)", () => {
    const chosen = (choices: Array<{ sku: string; quantity: number; name: string; imageUrl: string | null }>) =>
      snapshot({
        gifts: [
          {
            type: "CUSTOMER_CHOICE",
            promotionCode: "GWP-CHOICE",
            status: null,
            message: null,
            selectionMode: "CUSTOMER_CHOICE",
            giftItems: [{ sku: "SAMPLE-A", quantity: 1, name: "Rose Sample", imageUrl: null }],
            choices,
          },
        ],
      });
    const choice = { sku: "SAMPLE-B", quantity: 1, name: "Oud Sample", imageUrl: null };

    it("leads back to the bag when the shopper may choose, and is absent for an automatic gift", () => {
      render(<GiftWithPurchase currency="AED" snapshot={chosen([choice])} selectable={false} />);
      expect(screen.getByRole("link", { name: "Change gift" }).getAttribute("href")).toMatch(/\/cart#change-gift$/);
      cleanup();
      render(<GiftWithPurchase currency="AED" snapshot={chosen([])} selectable={false} />);
      expect(screen.queryByRole("link", { name: "Change gift" })).toBeNull();
    });

    // UAE-G1179: the bag's one "Change gift" is on the gift's own row (the offer line above only names it).
    it.each(["drawer", "page"] as const)("%s: the chosen gift's row has the bag's Change gift", (surface) => {
      render(<GiftWithPurchase currency="AED" snapshot={chosen([choice])} surface={surface} chooser={false} />);
      expect(screen.getAllByRole("button", { name: "Change gift" })).toHaveLength(1);
    });

    it("opens the gift choices on the bag, once", () => {
      window.history.replaceState(null, "", "/cart#change-gift");
      useCartStore.setState({ promotions: chosen([choice]), cartId: "cart-1" });
      useUiStore.getState().setCartOpen(true);
      render(<GiftChoiceHost />);
      expect(screen.getByText("Oud Sample")).toBeInTheDocument();
      expect(window.location.hash).toBe("");
      useUiStore.getState().setCartOpen(false);
      useGiftChoiceStore.getState().close();
    });
  });

  it("never opens by itself with the side bag when the bag offers the gift (owner 2026-12-17: it opened behind it)", () => {
    const waiting = snapshot({
      gifts: [
        {
          type: "CUSTOMER_CHOICE",
          promotionCode: "GWP-BAG",
          status: null,
          message: null,
          giftItems: [],
          choices: [{ sku: "SAMPLE-A", quantity: 1, name: "Rose Sample", imageUrl: null }],
        },
      ],
    });
    useCartStore.setState({ promotions: waiting, cartId: "cart-1" });
    useUiStore.getState().setCartOpen(true);
    const view = render(<GiftChoiceHost revealOverBag={false} />);
    expect(screen.queryByText("Rose Sample")).toBeNull();
    view.unmount();
    // A brand that keeps the reveal over its bag still gets it.
    render(<GiftChoiceHost />);
    expect(screen.getByText("Rose Sample")).toBeInTheDocument();
    useUiStore.getState().setCartOpen(false);
    useGiftChoiceStore.getState().close();
  });

  it("shows a removed gift instead of adding it", () => {
    render(
      <GiftWithPurchase currency="AED"
        snapshot={snapshot({
          gifts: [
            {
              type: "GIFT_WITH_PURCHASE",
              promotionCode: "GWP1",
              status: "REMOVED",
              message: null,
              giftItems: [
                {
                  sku: "SAMPLE",
                  quantity: 1,
                  name: "Arabian Oud Sample",
                  imageUrl: null,
                },
              ],
              choices: [],
            },
          ],
        })}
      />,
    );
    expect(screen.getByText("This free gift was removed.")).toBeInTheDocument();
    expect(screen.queryByText("Free gift added")).not.toBeInTheDocument();
    expect(
      awardedGiftLines(
        snapshot({
          gifts: [
            {
              type: "GIFT_WITH_PURCHASE",
              promotionCode: "GWP1",
              status: "REMOVED",
              message: null,
              giftItems: [
                {
                  sku: "SAMPLE",
                  quantity: 1,
                  name: "Arabian Oud Sample",
                  imageUrl: null,
                },
              ],
              choices: [],
            },
          ],
        }),
      ),
    ).toHaveLength(0);
  });

  it("shows a stored gift on a historical order without changing the discount", () => {
    render(
      <HistoricalGiftNote
        currency="AED"
        className="note"
        snapshot={{
          v: 1,
          gifts: [
            {
              type: "GIFT_WITH_PURCHASE",
              giftItems: [
                { sku: "SAMPLE", quantity: 1, name: "Arabian Oud Sample" },
              ],
            },
          ],
          totals: { discountTotal: "50.00" },
        }}
      />,
    );
    expect(screen.getByText("Free gift included")).toBeInTheDocument();
  });

  // QA 18 Dec: a "choose your gift" offer the shopper skipped gave no gift, yet the order page said
  // "Free gift included". The order's own lines decide.
  it("says a gift is included only when a gift line is on the order", () => {
    const offered = {
      v: 1,
      applied: [
        {
          code: "GWP_CHOICE",
          type: "GIFT_WITH_PURCHASE",
          giftSelectionMode: "CUSTOMER_CHOICE",
          giftItems: [],
          giftOptions: [{ sku: "ZAHRA", quantity: 1 }, { sku: "OUD", quantity: 1 }],
        },
      ],
    };
    const { rerender } = render(
      <HistoricalGiftNote currency="AED" className="note" snapshot={offered} lines={[{ isGift: false }]} />,
    );
    expect(screen.queryByText("Free gift included")).not.toBeInTheDocument();
    // A gift line on the order (and an older answer without isGift that names the given gift).
    rerender(
      <HistoricalGiftNote currency="AED" className="note" snapshot={offered} lines={[{ isGift: false }, { isGift: true }]} />,
    );
    expect(screen.getByText("Free gift included")).toBeInTheDocument();
    rerender(<HistoricalGiftNote currency="AED" className="note" snapshot={offered} lines={[{}]} />);
    expect(screen.queryByText("Free gift included")).not.toBeInTheDocument();
  });

  // Tester 2026-12-12: an earned gift that is out of stock vanished with no word. The quote
  // rejects it with its own reason (nothing is given); the shop says the gift is unavailable.
  it("tells the shopper an earned gift is out of stock", () => {
    const awards = readGiftAwards({
      applied: [],
      rejected: [{ code: "GWP_ZEYN", errorCode: "COUPON_NOT_APPLICABLE", reason: "GIFT_UNAVAILABLE", message: "GIFT_UNAVAILABLE", giftSkus: ["G1"] }],
    });
    expect(awards).toHaveLength(1);
    expect(awards[0]).toMatchObject({ promotionCode: "GWP_ZEYN", status: "UNAVAILABLE", giftItems: [] });
    // The shop's own words, never the code the row carries: which gift, and what happens next.
    expect(giftNotice(awards[0], englishTranslator, "Rave for Him Gift Set")).toBe(
      "Your free Rave for Him Gift Set is out of stock right now. It’s added back to your bag if it’s back in stock before you check out.",
    );
    expect(giftNotice(awards[0], englishTranslator)).toBe(
      "Your free gift is out of stock right now. It’s added back to your bag if it’s back in stock before you check out.",
    );
  });

  it("says nothing for other rejected offers, or a gift that was given", () => {
    expect(readGiftAwards({ applied: [], rejected: [{ code: "PCT10", reason: "MIN_ORDER" }] })).toEqual([]);
    const awards = readGiftAwards({
      applied: [{ type: "GIFT_WITH_PURCHASE", code: "GWP_ZEYN", giftItems: [{ sku: "G1", quantity: 1, unitPrice: "0.00" }] }],
      rejected: [{ code: "GWP_ZEYN", reason: "GIFT_UNAVAILABLE" }],
    });
    expect(awards.map((award) => award.status ?? null)).toEqual([null]);
  });

  it("links the gift to its product page when it has one", () => {
    const hit = matchGiftProduct([{ title: "Rave for Him Gift Set", sku: "G1", slug: "rave-for-him-gift-set" }], "G1");
    expect(hit?.slug).toBe("rave-for-him-gift-set");
    expect(matchGiftProduct([{ title: "Rave", sku: "G2" }], "G2")?.slug).toBeNull();
  });

  // The bag keeps the parsed snapshot and reads its gifts again: the message then lost the gift's name.
  it("still knows which gift is out of stock when the snapshot is read again", () => {
    const parsed = readPromotionSnapshot({
      applied: [{ kind: "AUTOMATIC", code: "LADDER", amount: "40.00" }],
      rejected: [{ code: "LADDER", reason: "GIFT_UNAVAILABLE", giftSkus: ["G1"] }],
    });
    expect(readGiftAwards(parsed)).toMatchObject([{ status: "UNAVAILABLE", unavailableSkus: ["G1"] }]);
  });

  it("names the out-of-stock gift by its shop name", () => {
    const [award] = readGiftAwards({ applied: [], rejected: [{ code: "GWP", reason: "GIFT_UNAVAILABLE", giftSkus: ["G0", "G1"] }] });
    const catalog = new Map([["G1", { title: "Rave for Him Gift Set" }]]);
    expect(unavailableGiftName(award, catalog)).toBe("Rave for Him Gift Set");
    expect(unavailableGiftName(award, new Map())).toBeNull();
  });
});
