"use client";

import { LineRemoveButton } from "@/features/cart/components/LineRemoveButton";
import { titleWords } from "@/lib/i18n/wordCase";
import { SkeletonBagLine } from "@/components/ui/Skeleton";
import { RecommendationSection } from "@/components/shared/RecommendationSection";
import { CartPaymentConfirmingNotice } from "./CartPaymentConfirmingNotice";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { SideSheet } from "@/components/ui/SideSheet";
import { BusyAmount, BusyRing, BusyStatus, busyButtonProps } from "@/components/ui/BusyContent";
import { Minus, Plus, ShoppingBag, X } from "lucide-react";
import { formatMoney } from "@/lib/format/money";
import { MERCH_RAIL_SLUGS, useMerchRail, useQuickAddPicks } from "@/features/merchandising";
import {
  EmptyBagRecovery,
  GiftWithPurchase,
  PromoLinePrice,
  PromotionProgressRail,
  PromotionQuickAdd,
  useFreeShippingBar,
} from "@/features/promotions";
import { EarnPreviewNote } from "@/features/loyalty/components/EarnPreviewNote";
import { LoyaltyDrawerNote } from "@/features/loyalty/components/LoyaltyDrawerNote";
import { useEarnPreview } from "@/features/loyalty/hooks/useEarnPreview";
import { useApplicablePromotions } from "@/features/promotions/hooks/useApplicablePromotions";
import { OnSaleNote } from "@/features/promotions/components/OnSaleNote";
import { ShopperPrice } from "@/features/catalog/components/ShopperPrice";
import { useGiftChoiceStore } from "@/features/promotions/giftChoiceStore";
import { useUiStore } from "@/stores/useUiStore";
import { useCartStore } from "@/stores/useCartStore";
import { distinctSize } from "../utils/distinctSize";
import { atLineLimit, lineLimitNote } from "../utils/lineLimit";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { BagLineNotices } from "./BagLineNotices";
import { useAddToCart } from "../hooks/useAddToCart";
import { useBag } from "../hooks/useBag";
import { useBagSeen } from "../hooks/useBagSeen";
import { AddIcon } from "@/components/ui/AddIcon";
import { BagGoalsLoading } from "@/features/promotions/components/BagGoalsLoading";
import { BundleLinePill } from "@/features/promotions/components/BundleLinePill";
import {
  CONFETTI_COLORS,
  CONFETTI_SHAPES,
  PopperBurstLayer,
  confettiShapeClass,
  useBundleCelebration,
  type ConfettiPiece,
} from "./BundleCelebration";
import {
  cartRec,
  cartRecMedia,
  cartRecAdd,
  cartRecCopy,
  cartRecName,
  cartRecPh,
  cartRecPrice,
  cartRecSize,
  cartRecs,
  cartRecsSwiper,
  cartRecsTitle,
  confettiLayer,
  confettiPiece,
  drawerActions,
  drawerCheckoutAmount,
  drawerBody,
  drawerCheckout,
  drawerCheckoutDot,
  drawerCheckoutRing,
  drawerClose,
  drawerEmpty,
  drawerEmptyCopy,
  drawerEmptyCta,
  drawerEmptyHero,
  drawerEmptyIcon,
  drawerEmptyTitle,
  drawerFoot,
  drawerHead,
  drawerItems,
  drawerLine,
  drawerLineActions,
  drawerLineBody,
  drawerLineImg,
  drawerLineMeta,
  drawerLineName,
  drawerLinePrice,
  lineQty,
  cartQtyLimit,
  drawerLineTop,
  lineNameBlock,
  drawerPanel,
  drawerPanelFlash,
  drawerTotalRow,
  drawerViewLink,
} from "@/styles/cartChrome";
import { listedOfferSaving } from "@/features/promotions/utils/appliedOffers";
import { EndedOffersNote } from "@/features/promotions/components/EndedOffersNote";
import { AppliedCampaigns } from "@/features/promotions/components/AppliedCampaigns";
import { LineOfferTags } from "@/features/promotions/components/LineOfferTags";
import { SizedImage } from "@/components/ui/SizedImage";

/**
 * `panelClassName`: a class on the panel for a brand's page design (Sapil v2 side cart, Website → Page designs →
 * Side cart → Design 2); the bag logic and its parts are the same for every look.
 */
export function CartSideSheet({ panelClassName }: { panelClassName?: string } = {}) {
  const copy = useShopCopy();
  const open = useUiStore((s) => s.cartOpen);
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const {
    lines,
    orderedLines,
    completedBundlePill,
    linesInPageLanguage,
    itemCount,
    syncing,
    quotePending,
    currency,
    checkoutBlocked,
    allUnavailable,
    amountDue,
    cartId,
    promotions,
    setLineQuantity,
    removeLine,
  } = useBag();
  useBagSeen(open);
  const { addToCart } = useAddToCart();
  // Every item is held: the bag is not empty, but there is nothing to order.
  const noneOrderable = useCartStore((s) => s.lines.length === 0 && s.unavailableLines.length > 0);

  const [addedRecs, setAddedRecs] = useState<Set<string>>(new Set());
  const giftFlash = useGiftChoiceStore((s) => s.flashing);
  const [isPanelFlash, setIsPanelFlash] = useState(false);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);
  const wasFreeRef = useRef<boolean | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const confettiLayerRef = useRef<HTMLDivElement>(null);

  const { unlocked } = useFreeShippingBar();
  const earnPreview = useEarnPreview({ cartId });
  const celebrateFree = unlocked;

  // Fires the "you qualify for free shipping" celebration — progress-bar
  // glow + panel flash + a confetti burst from the bar's fill — the first
  // time the subtotal actually crosses the threshold (not on every render
  // while it stays above it, and not on initial mount if it's already met).
  useEffect(() => {
    const previouslyFree = wasFreeRef.current;
    wasFreeRef.current = celebrateFree;
    if (!celebrateFree || previouslyFree !== false) return;

    setIsPanelFlash(false);
    const restart = requestAnimationFrame(() => {
      setIsPanelFlash(true);
    });

    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let clearConfetti: ReturnType<typeof setTimeout> | undefined;
    let showConfetti: number | undefined;
    if (!reduce) {
      const bar =
        panelRef.current?.querySelector("[data-ship-track]") ??
        panelRef.current;
      const layer = confettiLayerRef.current;
      let ox = 78;
      let oy = 22;
      if (bar && layer) {
        const br = bar.getBoundingClientRect();
        const lr = layer.getBoundingClientRect();
        if (br.width && lr.width) {
          ox = br.left - lr.left + br.width * 0.82;
          oy = br.top - lr.top + br.height * 0.72;
        }
      }
      const n = 58 + Math.floor(Math.random() * 19);
      const pieces: ConfettiPiece[] = [];
      for (let i = 0; i < n; i++) {
        const shape = CONFETTI_SHAPES[i % 3];
        const size = 6 + Math.random() * 8;
        const rain = i % 4 === 0;
        const angle = -Math.PI * 0.08 - Math.random() * Math.PI * 0.92;
        const dist = rain ? 90 + Math.random() * 170 : 48 + Math.random() * 190;
        const dx = Math.cos(angle) * dist + (Math.random() * 36 - 18);
        const dy = Math.sin(angle) * dist + (rain ? 130 : 36);
        pieces.push({
          id: `${Date.now()}-${i}`,
          shape,
          style: {
            "--x": rain ? `${6 + Math.random() * 88}%` : `${ox}px`,
            "--y": rain ? `${3 + Math.random() * 12}%` : `${oy}px`,
            "--w": `${shape === "ribbon" ? size * 0.42 : size}px`,
            "--h": `${shape === "ribbon" ? size * 1.4 : size}px`,
            "--c": CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            "--dx": `${dx}px`,
            "--dy": `${dy}px`,
            "--r0": `${Math.random() * 90 - 45}deg`,
            "--r1": `${140 + Math.random() * 300}deg`,
            "--d": `${Math.floor(i * 11)}ms`,
          },
        });
      }
      // Publish on the next frame (layout is measured above); state updates
      // belong in callbacks, not synchronously in the effect body.
      showConfetti = requestAnimationFrame(() => setConfetti(pieces));
      clearConfetti = setTimeout(() => setConfetti([]), 2100);
    }

    const clearFlash = setTimeout(() => setIsPanelFlash(false), 700);
    return () => {
      cancelAnimationFrame(restart);
      if (showConfetti !== undefined) cancelAnimationFrame(showConfetti);
      clearTimeout(clearFlash);
      if (clearConfetti) clearTimeout(clearConfetti);
    };
  }, [celebrateFree]);

  // Party poppers + panel flash when a bundle set completes (shared with the bag page).
  const popperBurst = useBundleCelebration({
    rootRef: panelRef,
    layerRef: confettiLayerRef,
    onFire: () => setIsPanelFlash(true),
    onClear: () => setIsPanelFlash(false),
  });

  // The drawer is mounted on every page: fetch its rail only once it is opened.
  // Never a product the offer quick-add list in the drawer shows (QA-70: one product, one list);
  // asked once the bag's offers are in (or failed), so a product does not show and then drop.
  const quickAdd = useQuickAddPicks();
  const recs = useMerchRail(MERCH_RAIL_SLUGS.cartLayer, quickAdd.shownIdList, {
    enabled: open && quickAdd.settled,
  }).slice(0, 6);
  const applicable = useApplicablePromotions().data;
  const promotionRecs = applicable?.recommendations?.products ?? [];

  return (
    <SideSheet
      open={open}
      onClose={() => setCartOpen(false)}
      label={copy("nav.bag")}
      className="w-full bg-transparent shadow-[-12px_0_48px_rgba(0,0,0,0.12)] sm:w-[480px] lg:w-[520px]"
    >
      <div
        className={`${drawerPanel} ${isPanelFlash || giftFlash ? drawerPanelFlash : ""}${panelClassName ? ` ${panelClassName}` : ""}`}
        ref={panelRef}
        // Nothing heavier than medium in the bag (owner's rule, app/globals.css; Sapil keeps its own).
        data-weight-cap=""
      >
        <div
          className={confettiLayer}
          ref={confettiLayerRef}
          aria-hidden="true"
        >
          {confetti.map((piece) => (
            <span
              key={piece.id}
              className={`${confettiPiece} ${confettiShapeClass(piece.shape)}`}
              style={piece.style as CSSProperties}
            />
          ))}
          <PopperBurstLayer burst={popperBurst} />
        </div>

        <header className={drawerHead}>
          <h2>{itemCount > 0 ? copy("cart.drawer.titleCount", { count: itemCount }) : copy("cart.drawer.title")}</h2>
          <button
            type="button"
            className={drawerClose}
            onClick={() => setCartOpen(false)}
            aria-label={copy("promo.close")}
          >
            <X size={18} />
          </button>
        </header>
        <CartPaymentConfirmingNotice compact />
        <div className={drawerBody}>
          {/* Free delivery and offer progress first, under the title (QA-60, the owner: as on the
              live store, the shopper sees it before the items).
              It scrolls with them: pinned, its goals left the lines a strip on a short phone (2026-12-17). */}
          {lines.length > 0 ? (
            // QA-114: the frame shows only around something. With every offer and free delivery
            // reached the rail draws nothing, and the bordered padding stood alone under the title.
            <div className="border-b border-[var(--line)] px-4 py-3 empty:hidden">
              <BagGoalsLoading>
                <PromotionProgressRail surface="drawer" inset={false} />
              </BagGoalsLoading>
            </div>
          ) : null}
          {lines.length > 0 ? null : (
            <div className={drawerEmpty}>
              <div className={drawerEmptyHero}>
                <span className={drawerEmptyIcon} aria-hidden="true">
                  <ShoppingBag size={24} strokeWidth={1.6} />
                </span>
                <p className={drawerEmptyTitle}>
                  {copy(noneOrderable ? "checkout.orderChanged.nothingOrderable" : "cart.empty.title")}
                </p>
                {noneOrderable ? null : <p className={drawerEmptyCopy}>{copy("cart.empty.body")}</p>}
                <LocaleLink
                  className={drawerEmptyCta}
                  href="/products"
                  onClick={() => setCartOpen(false)}
                >
                  {copy("cart.empty.shop")}
                </LocaleLink>
              </div>
              <EmptyBagRecovery surface="empty-cart" fit />
            </div>
          )}
          <div className={drawerItems}>
            {lines.length === 0
              ? null
              : !linesInPageLanguage
                ? // QA-115: the kept lines are in the other language until this language's answer lands.
                  lines.map((line) => (
                    <div className="px-4" key={line.variantId}>
                      <SkeletonBagLine />
                    </div>
                  ))
                : orderedLines.map((line) => {
                  return (
                    <article
                      className={drawerLine}
                      key={line.cartItemId ?? line.variantId}
                    >
                      <div className={drawerLineImg}>
                        {line.imageUrl ? (
                          <SizedImage width={76} src={line.imageUrl} alt="" />
                        ) : null}
                      </div>
                      <div className={drawerLineBody}>
                        <div className={drawerLineTop}>
                          <div className={lineNameBlock}>
                            <p className={drawerLineName}>{titleWords(line.title)}</p>
                            {distinctSize(line.title, line.sizeLabel) ? (
                              <p className={drawerLineMeta}><bdi>{distinctSize(line.title, line.sizeLabel)}</bdi></p>
                            ) : null}
                          </div>
                          {line.isSellable === false ? (
                            <p className={drawerLinePrice}>{copy("cart.unavailable.UNAVAILABLE")}</p>
                          ) : (
                            <PromoLinePrice
                              className={drawerLinePrice}
                              snapshot={promotions}
                              line={line}
                            />
                          )}
                        </div>
                        <LineOfferTags amounts="never" snapshot={promotions} line={line} currency={currency} className="col-span-2 mt-1" />
                        {/* QA-122: one pill in the page language, sized to its words. */}
                        <BundleLinePill pill={completedBundlePill(line)} className="col-span-2 mt-1" />
                        <div className={drawerLineActions}>
                          <div className={lineQty}>
                            <button
                              type="button"
                              onClick={() =>
                                setLineQuantity(line, Math.max(1, line.quantity - 1))
                              }
                              aria-label={copy("cart.line.decreaseNamed", { name: line.title })}
                              disabled={line.isSellable === false}
                            >
                              <Minus size={13} />
                            </button>
                            <span>{line.quantity}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setLineQuantity(line, line.quantity + 1)
                              }
                              aria-label={copy("cart.line.increaseNamed", { name: line.title })}
                              disabled={
                                line.isSellable === false || atLineLimit(line)
                              }
                            >
                              <Plus size={13} />
                            </button>
                          </div>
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
            {lines.length > 0 ? (
              <GiftWithPurchase currency={currency} surface="drawer" chooser={false} />
            ) : null}
            {/* Items left out of the order under the ones in it, not above the bag (owner, 2027-01-01). */}
            <BagLineNotices className="px-4 py-3" heldInDialog={{ active: open }} />
            {/* The shopper's own products come first, suggestions under them (Swiss team, 2026-12-25;
                QA-118 had them above the lines). A pick adds its line above, so the rail holds its place. */}
            {lines.length > 0 ? (
              <PromotionQuickAdd surface="drawer" holdPosition />
            ) : null}
          </div>

          {lines.length > 0 && promotionRecs.length === 0 && recs.length ? (
            <RecommendationSection as="div" surface="cart_drawer" products={recs} className={cartRecs}>
              <h3 className={cartRecsTitle}>{copy("cart.drawer.layer")}</h3>
              <div className={cartRecsSwiper} role="list">
                {recs.map((product, recIndex) => {
                  const canAdd = Boolean(product.variantId || product.sku);
                  const pressed = addedRecs.has(product.id);
                  // The bottle's own size; a product without one names none (never a fixed "50 ml").
                  const size = distinctSize(product.title, product.formatLabel);
                  return (
                    <article
                      className={cartRec}
                      key={product.id}
                      role="listitem"
                      data-rec-index={recIndex}
                    >
                      {product.imageUrl ? (
                        <span className={cartRecMedia}>
                          <SizedImage width={92} src={product.imageUrl} alt="" />
                        </span>
                      ) : (
                        <span className={cartRecPh} aria-hidden="true" />
                      )}
                      <div className={cartRecCopy}>
                        <p className={cartRecName}>{titleWords(product.title)}</p>
                        <p className={cartRecPrice}>
                          <ShopperPrice product={product} unavailable={copy("cart.unavailable.UNAVAILABLE")} nowClassName="" />
                        </p>
                        {size ? (
                          <p className={cartRecSize}>
                            <bdi>{size}</bdi>
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        className={cartRecAdd}
                        disabled={!canAdd}
                        aria-label={
                          pressed
                            ? copy("cart.addon.added", { name: product.title })
                            : copy("cart.addon.add", { name: product.title })
                        }
                        aria-pressed={pressed}
                        onClick={() => {
                          if (!canAdd) return;
                          void addToCart({
                            sku: product.sku,
                            variantId: product.variantId,
                            slug: product.slug,
                            title: product.title,
                            imageUrl: product.imageUrl,
                            price: product.price,
                            currency: product.currency,
                            quantity: 1,
                          });
                          setAddedRecs((prev) => new Set(prev).add(product.id));
                        }}
                      >
                        {pressed ? (
                          <span aria-hidden="true">✓</span>
                        ) : (
                          <AddIcon />
                        )}
                      </button>
                    </article>
                  );
                })}
              </div>
            </RecommendationSection>
          ) : null}
        </div>

        {/* Nothing to total or check out while the bag is empty. */}
        {lines.length > 0 ? (
          <footer className={drawerFoot}>
            <OnSaleNote />
            <EndedOffersNote className="mb-2 text-body-sm text-[var(--ink-2)]" />
            <DrawerOffers currency={currency} />
            {/* The total lives in the Checkout button (QA-65); only a bag with nothing left to buy
                says so here instead. */}
            {allUnavailable ? (
              <p className={drawerTotalRow} role="status">
                <strong>{copy("cart.unavailable.UNAVAILABLE")}</strong>
              </p>
            ) : null}
            {/* No Tabby box in the drawer (QA-56, the owner); the bag page, product page and
                checkout keep Tabby's snippet. */}
            {quotePending ? null : <LoyaltyDrawerNote />}
            {quotePending || !earnPreview.preview?.enabled ? null : (
              <div className="mb-3 flex items-center gap-1.5 font-sans text-label text-[#8a7d72] [&_.loyalty-earn-note]:m-0 [&_.loyalty-earn-note]:font-sans [&_.loyalty-earn-note]:text-label [&_.loyalty-earn-note]:text-[#8a7d72]">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  aria-hidden="true"
                  className="shrink-0 text-[#8a7d72]"
                >
                  <rect
                    x="1.5"
                    y="6"
                    width="11"
                    height="6.5"
                    rx="0.8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.1"
                  />
                  <path
                    d="M1.5 6h11M7 6v6.5M3.4 6c0-1.6 1.3-2.7 2.6-1.7.5.4.9 1 .9 1.7M10.6 6c0-1.6-1.3-2.7-2.6-1.7-.5.4-.9 1-.9 1.7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.1"
                  />
                </svg>
                <EarnPreviewNote preview={earnPreview.preview} />
              </div>
            )}
            {/* One row: "View bag", then "Checkout · total" (QA-65). While the bag syncs Checkout keeps
                its label and the last total, the ring takes the dot's place, and it waits (QA-72). */}
            <div className={drawerActions}>
              <LocaleLink className={drawerViewLink} href="/cart" onClick={() => setCartOpen(false)}>
                {copy("cart.drawer.viewBag")}
              </LocaleLink>
              <LocaleLink
                className={drawerCheckout}
                href="/checkout"
                aria-disabled={checkoutBlocked}
                {...busyButtonProps(syncing)}
                onClick={(event) => {
                  if (checkoutBlocked) {
                    event.preventDefault();
                    return;
                  }
                  setCartOpen(false);
                }}
              >
                <span>{copy("cart.drawer.checkout")}</span>
                <span className={drawerCheckoutDot} aria-hidden="true">
                  <span className={syncing || allUnavailable ? "invisible" : undefined}>·</span>
                  {syncing ? (
                    <span className={drawerCheckoutRing}>
                      <BusyRing />
                    </span>
                  ) : null}
                </span>
                {allUnavailable ? null : (
                  <BusyAmount amount={amountDue} currency={currency} className={drawerCheckoutAmount} />
                )}
                <BusyStatus busy={syncing} status={copy("cart.page.updating")} />
              </LocaleLink>
            </div>
            {/* The returns note lives on the bag page; checkout carries the legal line (QA-59). */}
          </footer>
        ) : null}
      </div>
    </SideSheet>
  );
}

/**
 * The drawer's offers as one line by the Checkout button, "Offers · −⃃452.81", that opens to one
 * row per offer (QA-82: offers belong with the totals, never as paragraphs in the pinned top).
 */
function DrawerOffers({ currency }: { currency: string | null }) {
  const copy = useShopCopy();
  const snapshot = useCartStore((s) => s.promotions);
  const saving = listedOfferSaving(snapshot);
  if (!(saving > 0) || !currency) return null;
  return (
    <details className="group/offers mb-2 text-body-sm text-[var(--ink)]">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <span className="inline-flex items-center gap-1.5">
          {copy("promotions.applied.list")}
          <svg viewBox="0 0 20 20" className="size-3.5 transition-transform group-open/offers:rotate-180 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M5 8l5 5 5-5" />
          </svg>
        </span>
        <span className="font-semibold tabular-nums" dir="ltr">
          −{formatMoney(saving, currency)}
        </span>
      </summary>
      <AppliedCampaigns snapshot={snapshot} hideGifts compact />
    </details>
  );
}

