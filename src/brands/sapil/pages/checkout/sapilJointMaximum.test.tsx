import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { loadSapilMessages } from "../../i18n/load";
import { SapilCopyProvider } from "../../i18n/SapilCopy";

/** A code that saves less because several offers reached their joint maximum says so on the bag page and in checkout. */
const REASON = "The combined discount limit reduced this offer.";
const state = vi.hoisted(() => ({
  code: "EID20",
  snapshot: null as unknown,
  nothing: () => null,
  /** What a page reads and this test does not look at: empty lists, no-ops and nothing. */
  rest: <T extends object>(known: T) =>
    new Proxy(known, {
      get: (target, key) =>
        key in target ? target[key as keyof T] : /^(on|set|handle|choose|fill|retry|adopt)[A-Z]/.test(String(key)) ? () => undefined : undefined,
    }),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/cart",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock("@/features/promotions/hooks/useCouponForm", async () => {
  const { jointMaximumNote } = await import("@/features/promotions/utils/appliedOffers");
  return {
    useCouponForm: () =>
      state.rest({ value: "", applied: { code: state.code }, cutNote: jointMaximumNote(state.snapshot as never, state.code), cartId: "cart-1" }),
  };
});
vi.mock("@/features/cart/hooks/useBagPage", () => ({
  useBagPage: () =>
    state.rest({ mounted: true, isEmpty: false, itemCount: 1, orderedLines: [], giftCards: [], blockingErrors: [], warnings: [], promotions: state.snapshot, currency: "AED", subtotal: 100, discount: 20, total: 80 }),
}));
vi.mock("@/features/cart/hooks/useBag", () => ({ useBag: () => state.rest({ promotions: state.snapshot }) }));
vi.mock("@/features/checkout/hooks/useCheckoutForm", () => ({
  applyGooglePlace: vi.fn(),
  useCheckoutForm: () =>
    state.rest({
      hydrated: true,
      showLayout: true,
      summaryOpen: true,
      checkout: state.rest({ paymentMethods: [], deliveryMethods: [] }),
      earnPreview: { preview: null },
      promoSnapshot: state.snapshot,
      currency: "AED",
      email: "",
      shipping: {},
      billing: {},
      billingSame: true,
      summaryLines: [],
      missThis: [],
      missThisSections: [],
      addressChoices: [],
      questions: [],
      answers: {},
      giftCards: [],
      warnings: [],
      leftOutCount: 0,
      subtotal: 100,
      discount: 20,
      total: 80,
    }),
}));
vi.mock("@/features/checkout/hooks/usePaymentOptions", () => ({ usePaymentOptions: () => state.rest({ groups: [] }) }));
vi.mock("@/features/promotions/hooks/useGiftAwards", () => ({ useGiftAwards: () => ({ views: [] }), useSavingsTotal: () => null }));
vi.mock("@/features/promotions/hooks/useFreeShippingBar", () => ({ useFreeShippingBar: () => ({ freeDelivery: { state: "NONE" } }) }));
vi.mock("@/features/markets/hooks/useMarketDelivery", () => ({ useMarketDelivery: () => state.rest({}) }));
vi.mock("@/features/site-pages/hooks/usePolicyLinks", () => ({ usePolicyLinks: () => ({}) }));
vi.mock("@/lib/google/GooglePlacesProvider", () => ({ GooglePlacesProvider: state.nothing }));
vi.mock("../../components/bag/SapilPromoProgress", () => ({ SapilPromoProgress: state.nothing }));
vi.mock("../../components/bag/SapilAppliedOffers", () => ({ SapilAppliedOffers: state.nothing }));
vi.mock("../../components/bag/SapilBagPicks", () => ({ SapilEmptyBagPicks: state.nothing, SapilQuickAdd: state.nothing }));
vi.mock("../../components/bag/SapilPaymentConfirming", () => ({ SapilPaymentConfirming: state.nothing }));
vi.mock("../../components/bag/SapilStickyCheckout", () => ({ SapilStickyCheckout: state.nothing }));
vi.mock("../../components/checkout/SapilPointsBox", () => ({ SapilPointsBox: state.nothing }));
vi.mock("../../components/checkout/CheckoutExtras", () => ({ EarnNote: state.nothing, GiftCardBox: state.nothing, MissThisRow: state.nothing, StoreCreditBox: state.nothing }));

import { SapilCartPage } from "./SapilCartPage";
import { SapilCheckoutPage } from "./SapilCheckoutPage";

const cut = (code: string) => ({ applied: [], rejected: [{ code, reason: "COMBINED_DISCOUNT_CAP", message: REASON }] });

it.each([
  ["the bag page", SapilCartPage],
  ["checkout", SapilCheckoutPage],
])("%s tells why the code saves less, and says nothing about another offer's cut", async (_, Page) => {
  const messages = await loadSapilMessages("en");
  const page = () => (
    <SapilCopyProvider messages={messages}>
      <Page />
    </SapilCopyProvider>
  );
  state.snapshot = cut("eid20");
  const { unmount } = render(page());
  expect(screen.getByText(REASON)).toBeTruthy();
  expect(screen.getAllByText("EID20").length).toBeGreaterThan(0);
  unmount();
  state.snapshot = cut("OTHER");
  render(page());
  expect(screen.getAllByText("EID20").length).toBeGreaterThan(0);
  expect(screen.queryByText(REASON)).toBeNull();
});
