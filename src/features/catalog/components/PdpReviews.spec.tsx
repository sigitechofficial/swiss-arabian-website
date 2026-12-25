import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { loadSapilMessages } from "@/brands/sapil/i18n/load";
import { SapilCopyProvider } from "@/brands/sapil/i18n/SapilCopy";
import { PdpReviews as SapilPdpReviews } from "@/brands/sapil/components/product-page/PdpReviews";
import { LandingReviews } from "@/features/home/components/landing/LandingReviews";
import { ShopLocaleProvider } from "@/lib/i18n/ShopLocaleProvider";
import type { Messages } from "@/lib/i18n/messages";
import ar from "@/messages/ar.json";
import en from "@/messages/en.json";
import { parsePdpReviews } from "../utils/pdpReviews";
import { productJsonLd } from "./CatalogJsonLd";
import { PdpReviews } from "./PdpReviews";

vi.mock("next/navigation", async (orig) => ({
  ...(await orig<typeof import("next/navigation")>()),
  usePathname: () => "/ar/products/oud",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock("../hooks/useWriteReview", () => ({ useWriteReview: () => ({ canWrite: false, form: { register: () => ({}), formState: { errors: {} } }, t: { ratings: [], starsOf: () => "" } }) }));
vi.mock("@/brands/sapil/components/product-page/SapilWriteReview", () => ({ SapilWriteReview: () => null }));
vi.mock("@/features/markets/hooks/useSelectedCatalogMarket", () => ({ useSelectedCatalogMarket: () => ({ zoneCode: "QAT" }) }));

const MESSAGES: Record<string, Messages> = { ar: ar as unknown as Messages, en: en as unknown as Messages };
const ORIGINAL = "Deep oud that lasts all day.";
const ARABIC = "عود عميق يدوم طوال اليوم.";
const item = (over = {}) => ({
  reviewId: "r1",
  rating: 5,
  title: "Wonderful",
  body: ORIGINAL,
  language: "en",
  translation: { language: "ar", title: "رائع", body: ARABIC },
  displayName: "Amal K.",
  verifiedPurchase: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  helpfulCount: 0,
  reply: null,
  photos: [],
  variant: null,
  ...over,
});
const payload = (over = {}) =>
  parsePdpReviews({
    summary: { productId: "p1", averageRating: 5, reviewCount: 1, ratingBreakdown: { "5": 1 }, verifiedPurchaseCount: 1 },
    items: [item(over)],
    total: 1,
    starsVisible: true,
    display: { marketOnly: true },
  })!;

const sapil: Record<string, Awaited<ReturnType<typeof loadSapilMessages>>> = {};
beforeAll(async () => {
  for (const locale of ["en", "ar"]) sapil[locale] = await loadSapilMessages(locale);
});
afterEach(cleanup);

describe.each([
  ["Swiss Arabian", PdpReviews],
  ["Sapil", SapilPdpReviews],
])("product page reviews in other languages: %s", (_brand, Reviews) => {
  const show = (locale: string, over = {}) =>
    render(
      <ShopLocaleProvider locale={locale} messages={MESSAGES[locale]}>
        <SapilCopyProvider messages={sapil[locale]}>
          <Reviews productId="p1" productTitle="Oud" reviews={payload(over)} />
        </SapilCopyProvider>
      </ShopLocaleProvider>,
    );

  it("shows the translation, says so, and gives the original back", () => {
    show("ar");
    expect(screen.getByText(ARABIC)).toBeTruthy();
    expect(screen.queryByText(ORIGINAL)).toBeNull();
    expect(screen.getByText("مترجَم")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "عرض النص الأصلي" }));
    const original = screen.getByText(ORIGINAL);
    expect([original.getAttribute("lang"), original.getAttribute("dir")]).toEqual(["en", "ltr"]);
    expect(screen.queryByText("مترجَم")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "عرض الترجمة" }));
    expect(screen.getByText(ARABIC)).toBeTruthy();
  });

  it("without a translation shows the original in its own direction, unmarked", () => {
    show("en", { language: "ar", title: null, body: ARABIC, translation: null });
    const body = screen.getByText(ARABIC);
    expect([body.getAttribute("lang"), body.getAttribute("dir")]).toEqual(["ar", "rtl"]);
    expect(screen.queryByText("Translated")).toBeNull();
    cleanup();
    show("en", { language: null, translation: null });
    expect(screen.getByText(ORIGINAL).getAttribute("dir")).toBe("auto");
  });

  it("keeps the name in its own direction", () => {
    show("en", { displayName: "عميل ت." });
    expect(screen.getByText("عميل ت.").tagName).toBe("BDI");
  });

  it("never says which market the reviews are from", () => {
    const { container } = show("en");
    expect(container.textContent).not.toMatch(/market|country/i);
  });
});

it("home page testimonials mark a translation and keep the original one press away", () => {
  render(
    <ShopLocaleProvider locale="ar" messages={MESSAGES.ar}>
      <LandingReviews items={[{ id: "r1", body: ARABIC, language: "ar", original: { body: ORIGINAL, language: "en" }, reviewerName: "Amal K.", rating: 5 }]} />
    </ShopLocaleProvider>,
  );
  const card = within(screen.getAllByRole("listitem")[0]);
  expect(card.getByText(ARABIC)).toBeTruthy();
  fireEvent.click(card.getByRole("button", { name: "عرض النص الأصلي" }));
  expect(card.getByText(ORIGINAL).getAttribute("lang")).toBe("en");
});

it("structured data names the language of a review's words", () => {
  const data = productJsonLd({
    name: "Oud",
    url: "/ar/products/oud",
    reviews: [{ rating: 5, author: "Amal K.", body: ARABIC, inLanguage: "ar" }],
  } as Parameters<typeof productJsonLd>[0]);
  expect(data.review?.[0]).toMatchObject({ reviewBody: ARABIC, inLanguage: "ar" });
});
