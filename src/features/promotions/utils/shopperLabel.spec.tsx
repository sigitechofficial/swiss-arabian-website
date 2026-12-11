import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { createTranslator, englishTranslator, type MessageValue } from "@/lib/i18n/messages";
import ar from "@/messages/ar.json";
import { OtherOffersLine } from "../components/OtherOffersLine";
import { OrderAppliedOffers } from "../components/OrderAppliedOffers";
import type { PdpOffer } from "../types/offerVoucher";
import { voucherSubline } from "./offerVoucher";
import { shopperLabel } from "./shopperLabel";

afterEach(() => cleanup());

const labels = { en: "Spend more save more", ar: "خصم 10%" };

describe("offer names in the page's language (QA-97)", () => {
  it("picks the page's language from labels, then the base language, else the request's label", () => {
    expect(shopperLabel({ label: "Spend more save more", labels }, "ar")).toBe("خصم 10%");
    expect(shopperLabel({ label: "x", labels }, "ar-AE")).toBe("خصم 10%");
    expect(shopperLabel({ label: "Spend more save more", labels }, "en")).toBe("Spend more save more");
    // Never another language's entry: the server's own label for the request.
    expect(shopperLabel({ label: "Remise", labels }, "fr")).toBe("Remise");
    expect(shopperLabel({ title: "Bag offer" }, "ar")).toBe("Bag offer");
    expect(shopperLabel(null, "ar")).toBe("");
  });
});

describe("the voucher's other offers keep each name isolated (QA-79)", () => {
  const offer = (id: string, short: string): PdpOffer => ({ id, tag: "", icon: "star", title: id, short });
  const arabic = createTranslator("ar", ar as unknown as Record<string, MessageValue>);

  it("sets each name in its own bdi inside the page's sentence", () => {
    const subline = voucherSubline([offer("a", "Main"), offer("b", "10% off · spend ⃃400+"), offer("c", "Free gift")], arabic);
    expect(subline).not.toBeNull();
    const { container } = render(<OtherOffersLine subline={subline!} />);
    const names = [...container.querySelectorAll("bdi")].map((node) => node.textContent);
    expect(names).toEqual(["10% off · spend ⃃400+", "Free gift"]);
    expect(container.textContent).toContain("بالإضافة إلى");
    expect(container.textContent).not.toContain("\u0000");
  });

  it("has no line for a single offer", () => {
    expect(voucherSubline([offer("a", "Main")], englishTranslator)).toBeNull();
  });
});

describe("the order page lists the order's own offers", () => {
  it("names them as frozen with the order, in the page's language", () => {
    const { container } = render(
      <dl>
        <OrderAppliedOffers
          currency="AED"
          offers={[
            { code: "LADDER", label: "Spend more save more", labels, amount: "39.75", level: "ORDER" },
            { code: "SHIP", label: "Free delivery", amount: "0", level: "SHIPPING" },
          ]}
        />
      </dl>,
    );
    const rows = container.querySelectorAll("dt");
    expect(rows).toHaveLength(1);
    // Outside a page provider the address decides the language: English here.
    expect(rows[0].textContent).toBe("Spend more save more");
    expect(container.querySelector("dd")?.textContent).toContain("39.75");
  });
});
