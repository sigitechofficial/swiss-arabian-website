"use client";

import { LineRemoveButton } from "@/features/cart/components/LineRemoveButton";
import { titleWords } from "@/lib/i18n/wordCase";
import { useSavingsTotal } from "@/features/promotions/hooks/useGiftAwards";
import { EndedOffersNote } from "@/features/promotions/components/EndedOffersNote";
import { deliverySaving, offersCoverDiscount } from "@/features/promotions/utils/moneySummaryRows";
import { PageLoading } from "@/components/ui/PageLoading";
import { BusyRows } from "@/components/ui/BusyContent";
import { useRef, useState } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { railSourceOf, useBagAddOnsState } from "@/features/merchandising";
import {
  type CatalogProduct,
} from "@/features/catalog/constants/catalogProducts";
import { StaffDiscountSummary } from "@/features/employeeBenefits/components/StaffDiscountSummary";
import { EarnPreviewNote } from "@/features/loyalty/components/EarnPreviewNote";
import { LoyaltyRedemptionEditor } from "@/features/loyalty/components/LoyaltyRedemptionEditor";
import { useEarnPreview } from "@/features/loyalty/hooks/useEarnPreview";
import { loyaltyLineFromQuote } from "@/features/loyalty/hooks/useLoyaltyRedemption";
import { useUiStore } from "@/stores/useUiStore";
import { useCartStore } from "@/stores/useCartStore";
import {
  cartCrumbs,
  cartCrumbsList,
  collectionHeadFlush,
  pageTitle,
  surfaceCardPad,
} from "@/styles/shopChrome";
import { pageContainer } from "@/styles/siteChrome";
import {
  cartEmptyHero,
  cartEmptyRails,
  cartEmptyState,
  cartHint,
  cartItemsCol,
  cartLayout,
  cartLinesCard,
  cartPageCount,
  cartPageHead,
  cartRow,
  cartRowActions,
  cartRowBody,
  cartQtyLimit,
  cartRowMedia,
  cartRowMeta,
  cartRowName,
  cartRowPrice,
  cartRowTop,
  lineNameBlock,
  cartSummary,
  cartSummaryPlace,
  cartSummaryTitle,
  cartTotals,
  lineQty,
  confettiLayer,
  drawerPanelFlash,
  drawerEmptyCopy,
  drawerEmptyCta,
  drawerEmptyIcon,
  drawerEmptyTitle,
} from "@/styles/cartChrome";
import { distinctSize } from "../utils/distinctSize";
import { atLineLimit, lineLimitNote } from "../utils/lineLimit";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { addItemOptimistic } from "../api/optimisticCart";
import { useBagPage } from "../hooks/useBagPage";
import { BundleLinePill } from "@/features/promotions/components/BundleLinePill";
import { cartErrorMessage } from "../constants/validationMessages";
import {
  CouponForm,
  AppliedCampaigns,
  EmptyBagRecovery,
  GiftCardForm,
  GiftWithPurchase,
  MoneySummary,
  PromoLinePrice,
  PromotionProgressRail,
  PromotionQuickAdd,
} from "@/features/promotions";
import { MissThisSlot, MissThisSwiper } from "./MissThisSwiper";
import { BagGoalsLoading } from "@/features/promotions/components/BagGoalsLoading";
import { OnSaleNote } from "@/features/promotions/components/OnSaleNote";
import { CartTabbyPromo } from "./CartTabbyPromo";
import { CartTamaraPromo } from "./CartTamaraPromo";
import { CartStickyCheckout } from "./CartStickyCheckout";
import { CartSummaryActions } from "./CartSummaryActions";
import { ReturnTermsNote } from "@/features/afterSales/components/ReturnTermsNote";
import { CartPaymentConfirmingNotice } from "./CartPaymentConfirmingNotice";
import { BagLineNotices } from "./BagLineNotices";
import { PopperBurstLayer, useBundleCelebration } from "./BundleCelebration";
import { listedCouponSaving, listedDeliveryOfferSaving, listedOfferSaving } from "@/features/promotions/utils/appliedOffers";
import { LineOfferTags, linesSaving } from "@/features/promotions/components/LineOfferTags";
import { SizedImage } from "@/components/ui/SizedImage";

export function CartPageView() {
  const copy = useShopCopy();
  const {
    totals,
    orderedLines,
    completedBundlePill,
    setLineQuantity,
    removeLine,
    isEmpty,
    ready,
    itemCount,
    subtotal,
    currency,
    promotions,
    employeeCheckout,
    loyaltyRedemption,
    cartId,
    syncing,
    quotePending,
    quoteFailed,
    retryQuote,
    discount,
    shipDiscount,
    shipping,
    shippingEstimated,
    deliveryListFee,
    giftCards,
    storeCredit,
    total,
    amountPayable,
    payableRounding,
    blockingErrors,
    priceChanged,
    validating,
    checkoutDisabled,
    goToCheckout,
  } = useBagPage();
  const earnPreview = useEarnPreview({ cartId });
  // While the bag syncs or is checked the buttons keep their labels with a moving sweep; the status
  // is for screen readers only (QA-72: "Checking availability…" read as frozen text).
  const checkoutLabel = copy("cart.page.checkout");
  const checkoutBusy = syncing || validating;
  const checkoutBusyStatus = syncing ? copy("cart.page.updating") : copy("cart.page.checking");
  // The phone bar shows the total beside the button, so "Checkout" is enough there (C52).
  const stickyCheckoutLabel = copy("cart.page.checkoutShort");

  // Completing a bundle on this page: bring the "You saved" banner into view,
  // then the same party poppers + flash as the bag drawer. Skipped while the
  // drawer is open — it celebrates there instead.
  const drawerOpen = useUiStore((s) => s.cartOpen);
  // The loading bag shows as many lines as the badge says (QA-102: a one-item bag never flashes three).
  const bagLineCount = useCartStore((s) => s.lines.length);
  const itemsColRef = useRef<HTMLDivElement>(null);
  const confettiLayerRef = useRef<HTMLDivElement>(null);
  const checkoutButtonRef = useRef<HTMLButtonElement>(null);
  const [linesFlash, setLinesFlash] = useState(false);
  const popperBurst = useBundleCelebration({
    rootRef: itemsColRef,
    layerRef: confettiLayerRef,
    enabled: !drawerOpen,
    beforeFire: (banner, reduceMotion) => {
      if (!banner) return 0;
      const box = banner.getBoundingClientRect();
      const inView = box.top >= 160 && box.bottom <= window.innerHeight - 40;
      if (inView) return 0;
      banner.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "center",
      });
      return 550;
    },
    onFire: () => setLinesFlash(true),
    onClear: () => setLinesFlash(false),
  });

  // The market's "Don't miss this" rail for this bag: pinned, bought together, add-ons (QA-70).
  // Never a product the offer quick-add list below shows: one product, one list.
  const { products: missThis, sections: missThisSections, loading: missThisLoading } = useBagAddOnsState({ placement: "bag", excludeQuickAdd: true });
  // Total savings: the line offers plus each free gift's value (owner: "Count the gift").
  const savingsTotal = useSavingsTotal(
    promotions,
    currency ?? null,
    linesSaving(promotions),
    deliverySaving(deliveryListFee, shipping, shipDiscount),
  );

  // Instant: the line lands in the bag now; the API sync runs behind.
  function addFromCart(product: CatalogProduct) {
    if (!product.sku && !product.variantId) return;
    addItemOptimistic({
      sku: product.sku,
      variantId: product.variantId,
      quantity: 1,
      railSource: railSourceOf(product),
      line: {
        slug: product.slug,
        title: product.title,
        imageUrl: product.imageUrl ?? undefined,
        unitPrice: product.price ?? 0,
        currency: product.currency,
        // The bottle's own size, never a fixed "50 ml".
        sizeLabel: distinctSize(product.title, product.formatLabel) ?? undefined,
      },
    });
  }

  return (
    // Nothing heavier than medium on the bag page (owner's rule, app/globals.css).
    <div data-weight-cap="">
      <section className={collectionHeadFlush} aria-labelledby="cart-heading">
        <div className={pageContainer}>
          <nav
            className={cartCrumbs}
            aria-label={copy("account.breadcrumbNav")}
          >
            <ol className={cartCrumbsList} role="list">
              <li>
                <LocaleLink href="/">{copy("home")}</LocaleLink>
              </li>
              <li aria-current="page">{copy("nav.bag")}</li>
            </ol>
          </nav>

          <header className={cartPageHead}>
            <h1 className={pageTitle} id="cart-heading">
              {copy("cart.page.title")}
            </h1>
            {ready && !isEmpty ? (
              <span className={cartPageCount}>
                ({copy("cart.page.items", { count: itemCount })})
              </span>
            ) : null}
          </header>

          <CartPaymentConfirmingNotice />
          {/* Nothing orderable left: the notices are all the bag has, so they lead. */}
          {isEmpty ? <BagLineNotices className="mb-6" heldInDialog={{ active: true }} /> : null}

          {!ready ? (
            <PageLoading shape="bag" lines={bagLineCount} label={copy("loadingLabel.bag")} />
          ) : !isEmpty ? (
            <div className={cartLayout} id="cart-page-layout">
              <div
                className={cartItemsCol}
                ref={itemsColRef}
              >
                <div
                  className={confettiLayer}
                  ref={confettiLayerRef}
                  aria-hidden="true"
                >
                  <PopperBurstLayer burst={popperBurst} />
                </div>
                {/* QA-122: the free delivery and offer progress comes first, in a card of its own
                    (owner); hidden when there is nothing to say. */}
                <div className={`${cartLinesCard} ${surfaceCardPad} empty:hidden`}>
                  <BagGoalsLoading>
                    <PromotionProgressRail surface="cart" inset={false} />
                  </BagGoalsLoading>
                </div>
                <div
                  aria-live="polite"
                  className={`${cartLinesCard} ${linesFlash ? drawerPanelFlash : ""}`}
                >
                  {orderedLines.map((line) => {
                    return (
                      <article
                        className={cartRow}
                        key={line.cartItemId ?? line.variantId}
                      >
                        {/* The name beside it is the same link: the photo is for the mouse only. */}
                        {line.slug ? (
                          <LocaleLink className={cartRowMedia} href={`/products/${line.slug}`} tabIndex={-1} aria-hidden="true">
                            {line.imageUrl ? <SizedImage width={120} src={line.imageUrl} alt="" /> : null}
                          </LocaleLink>
                        ) : (
                          <span className={cartRowMedia}>
                            {line.imageUrl ? <SizedImage width={120} src={line.imageUrl} alt="" /> : null}
                          </span>
                        )}
                        <div className={cartRowBody}>
                          <div className={cartRowTop}>
                            <div className={lineNameBlock}>
                              <h3 className={cartRowName}>
                                {line.slug ? (
                                  <LocaleLink href={`/products/${line.slug}`}>{titleWords(line.title)}</LocaleLink>
                                ) : (
                                  titleWords(line.title)
                                )}
                              </h3>
                              {distinctSize(line.title, line.sizeLabel) ? (
                                <p className={cartRowMeta}>
                                  <bdi>{distinctSize(line.title, line.sizeLabel)}</bdi>
                                </p>
                              ) : null}
                            </div>
                            {line.isSellable === false ? (
                              <p className={cartRowPrice}>
                                {copy("cart.unavailable.UNAVAILABLE")}
                              </p>
                            ) : (
                              <PromoLinePrice
                                className={cartRowPrice}
                                snapshot={promotions}
                                line={line}
                              />
                            )}
                          </div>
                          {/* QA-113: the offer tags span the row (as in the drawer). In one cell their long names widened
                              the stepper's column to fit them, leaving Remove a 0px column over the "+". */}
                          <LineOfferTags amounts="never" snapshot={promotions} line={line} currency={currency ?? null} className="col-span-2 mt-1" />
                          {/* QA-122: one pill in the page language, sized to its words (was two, the second
                              stretched across the stepper's column). */}
                          <BundleLinePill pill={completedBundlePill(line)} className="col-span-2 mt-1" />
                          <div className={cartRowActions}>
                            <span className={lineQty}>
                              {/* Named after the line's product (UAE-G903: every line had the same three buttons). */}
                              <button
                                type="button"
                                aria-label={copy("cart.line.decreaseNamed", { name: line.title })}
                                disabled={line.isSellable === false}
                                onClick={() =>
                                  setLineQuantity(
                                    line,
                                    Math.max(1, line.quantity - 1),
                                  )
                                }
                              >
                                <Minus size={13} />
                              </button>
                              <span dir="ltr">{line.quantity}</span>
                              <button
                                type="button"
                                aria-label={copy("cart.line.increaseNamed", { name: line.title })}
                                disabled={
                                  line.isSellable === false || atLineLimit(line)
                                }
                                onClick={() =>
                                  setLineQuantity(line, line.quantity + 1)
                                }
                              >
                                <Plus size={13} />
                              </button>
                            </span>
                            <LineRemoveButton name={line.title} onRemove={() => removeLine(line)} />
                          </div>
                          {lineLimitNote(line, copy) ? (
                            <p className={cartQtyLimit} role="status">
                              {lineLimitNote(line, copy)}
                            </p>
                          ) : null}
                        </div>
                      </article>
                    );
                  })}
                  {quotePending ? null : (
                    <GiftWithPurchase snapshot={promotions} currency={currency} surface="page" chooser={false} />
                  )}
                </div>
                {/* Items left out of the order, under the ones in it (owner, 2027-01-01). */}
                <BagLineNotices heldInDialog={{ active: true }} />
                {/* The products that complete an offer; the 22px inset keeps the first pick off the card's edge. */}
                <div className={`${cartLinesCard} ${surfaceCardPad} empty:hidden`}>
                  <PromotionQuickAdd surface="cart" />
                </div>
                {/* "Don't miss this" sits under the bag items: the shopper's own products come first (Swiss
                    team, 2026-12-25; it was above them since 2026-12-17). */}
                {/* One block: the rows sit close together, whatever gap the page has between its cards. */}
                <div className="empty:hidden">
                  {missThis.length ? (
                    <MissThisSwiper
                      products={missThis}
                      addingSlug={null}
                      onAdd={(p) => addFromCart(p)}
                    />
                  ) : missThisLoading ? (
                    // The rail's place while its first answer loads: on phones the summary below does not jump when it lands.
                    <MissThisSlot />
                  ) : null}
                  {missThisSections.map((section) => (
                    <MissThisSwiper
                      key={section.id}
                      title={section.title}
                      products={section.products}
                      addingSlug={null}
                      onAdd={(p) => addFromCart(p)}
                    />
                  ))}
                </div>
              </div>

              <aside
                className={`${cartSummary} ${cartSummaryPlace}`}
                aria-label={copy("orders.summary")}
              >
                <h2 className={cartSummaryTitle}>{copy("orders.summary")}</h2>
                <StaffDiscountSummary
                  checkout={employeeCheckout}
                  currency={currency}
                  itemNames={Object.fromEntries(
                    orderedLines.flatMap((line) =>
                      line.cartItemId ? [[line.cartItemId, line.title]] : [],
                    ),
                  )}
                />
                {quotePending ? null : <OnSaleNote />}
                {/* Open from the start (owner, 2026-12-11: "yes"): the code fields are visible, not one folded line. */}
                <CouponForm />
                {quotePending ? null : <LoyaltyRedemptionEditor />}
                <GiftCardForm />
                {subtotal == null || total == null ? (
                  // No totals yet: a moving placeholder while the bag is priced, never a frozen
                  // line; when pricing failed, say so and offer to try again (user, 2026-12-15).
                  quoteFailed ? (
                    <div className={cartHint} role="alert" data-quote-failed>
                      <p className="m-0">{copy("cart.page.quoteFailed")}</p>
                      <button type="button" className="mt-1 cursor-pointer border-0 bg-transparent p-0 font-semibold text-[var(--ink)] underline [font:inherit]" onClick={retryQuote}>
                        {copy("tryAgain")}
                      </button>
                    </div>
                  ) : quotePending ? (
                    <BusyRows className={cartTotals} rows={4} status={copy("cart.page.updatingOffers")} />
                  ) : null
                ) : (
                  <>
                  {/* No end dates in the summary rows (owner): the totals read cleaner. */}
                  <EndedOffersNote className={cartHint} />
                  <AppliedCampaigns compact />
                  <MoneySummary
                    offersListed={offersCoverDiscount(listedOfferSaving(promotions) + listedCouponSaving(promotions), discount ?? 0)}
                    deliveryOffersListed={offersCoverDiscount(
                      listedDeliveryOfferSaving(promotions) + listedCouponSaving(promotions, "delivery"),
                      shipDiscount ?? 0,
                    )}
                    className={cartTotals}
                    currency={currency}
                    subtotal={subtotal}
                    discount={discount}
                    shipping={shipping}
                    shippingLabel={shippingEstimated ? copy("cart.standardDelivery") : undefined}
                    shippingDiscount={shipDiscount}
                    deliveryListFee={deliveryListFee}
                    tax={totals?.tax ?? 0}
                    taxLabel={totals?.taxLabel}
                    taxLabels={totals?.taxLabels}
                    taxIncluded={totals?.taxIncluded}
                    total={total}
                    amountPayable={amountPayable}
                    payableRounding={payableRounding}
                    loyalty={loyaltyLineFromQuote(loyaltyRedemption)}
                    giftCards={giftCards}
                    storeCredit={storeCredit}
                    busy={checkoutBusy}
                    totalSavings={savingsTotal ?? 0}
                  />
                  </>
                )}
                {priceChanged ? (
                  <p className={cartHint} role="status">
                    {copy("checkout.issue.ITEM_PRICE_CHANGED")}
                  </p>
                ) : null}
                {blockingErrors.length ? (
                  <ul className={cartHint} role="alert">
                    {blockingErrors.map((issue, index) => (
                      <li key={`${issue.type}-${issue.cartItemId ?? index}`}>
                        {cartErrorMessage(issue.type, issue.message, copy)}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <CartSummaryActions
                  checkoutRef={checkoutButtonRef}
                  checkoutLabel={checkoutLabel}
                  checkoutDisabled={checkoutDisabled}
                  busy={checkoutBusy}
                  busyStatus={checkoutBusyStatus}
                  onCheckout={goToCheckout}
                  continueLabel={copy("track.continueShopping")}
                  lateNotes={
                    <>
                      {/* Instalment quotes need the amount's currency: hidden until it is known. */}
                      {total == null || !currency ? null : (
                        <CartTabbyPromo
                          amount={amountPayable ?? total}
                          currency={currency}
                        />
                      )}
                      {total == null || !currency ? null : (
                        <CartTamaraPromo
                          amount={amountPayable ?? total}
                          currency={currency}
                        />
                      )}
                      {quotePending ? null : (
                        <EarnPreviewNote
                          preview={earnPreview.preview}
                          variant="block"
                          showBasis
                        />
                      )}
                    </>
                  }
                />
                {/* The market's return terms, generated from its settings (not a
                    fixed promise): how offers, gifts and delivery work on a return. */}
                <ReturnTermsNote className="mt-3 text-center text-caption leading-relaxed text-sa-muted" />
              </aside>
              <CartStickyCheckout
                total={amountPayable ?? total ?? null}
                currency={currency ?? null}
                label={stickyCheckoutLabel}
                disabled={checkoutDisabled}
                busy={checkoutBusy}
                busyStatus={checkoutBusyStatus}
                onCheckout={goToCheckout}
                summaryButtonRef={checkoutButtonRef}
              />
            </div>
          ) : (
            <section className={cartEmptyState}>
              <div className={cartEmptyHero}>
                <span className={drawerEmptyIcon} aria-hidden="true">
                  <ShoppingBag size={24} strokeWidth={1.6} />
                </span>
                <p className={drawerEmptyTitle}>{copy("cart.empty.title")}</p>
                <p className={drawerEmptyCopy}>{copy("cart.empty.body")}</p>
                <LocaleLink className={drawerEmptyCta} href="/products">
                  {copy("cart.empty.shop")}
                </LocaleLink>
              </div>
              <div className={cartEmptyRails}>
                <EmptyBagRecovery surface="empty-cart" />
              </div>
            </section>
          )}
        </div>
      </section>
    </div>
  );
}
