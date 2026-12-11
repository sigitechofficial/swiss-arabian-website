import { describe, expect, it } from "vitest";
import { formatMoney } from "@/lib/format/money";
import { itemPrice } from "../utils/itemPrice";
import { readOutOfStock } from "./outOfStock";
import { readApplicablePromotions } from "./promotions";

// QA-111 regression: the cards draw their price from `amount`; every reader must keep it. The
// response is shaped as on /ar (the text is amount-first, which is never parsed).
const arabicProduct = {
  productId: "p1",
  sku: "SECRET-MUSK",
  slug: "secret-musk",
  title: "سيكرت مسك",
  image: null,
  price: "160.00 AED",
  amount: "160.00",
  inStock: true,
};

describe("readers keep the amount the cards draw", () => {
  it("bag quick-add recommendations", () => {
    const read = readApplicablePromotions({
      recommendations: { heading: "الأكثر مبيعاً", addLabel: "أضف", products: [arabicProduct] },
    });
    const product = read.recommendations?.products[0];
    expect(product?.amount).toBe("160.00");
    expect(itemPrice(product!, "AED")).toBe(formatMoney(160, "AED"));
  });

  it("out-of-stock alternatives", () => {
    const read = readOutOfStock({ outOfStock: true, heading: "بدائل", products: [arabicProduct] });
    expect(read.products[0]?.amount).toBe("160.00");
    expect(itemPrice(read.products[0]!, "AED")).toBe(formatMoney(160, "AED"));
  });
});
