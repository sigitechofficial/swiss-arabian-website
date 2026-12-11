"use client";

import { RecommendationSection } from "@/components/shared/RecommendationSection";
import { CartPaymentConfirmingNotice } from "./CartPaymentConfirmingNotice";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { SideSheet } from "@/components/ui/SideSheet";
import { BusyAmount, BusyLabel, busyButtonProps } from "@/components/ui/BusyContent";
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
import { useCardOffers } from "@/features/promotions/hooks/useCardOffers";
import { OnSaleNote } from "@/features/promotions/components/OnSaleNote";
import { PromoPrice, promoPriceBelow } from "@/features/catalog/components/MarkdownPrice";
import { useGiftChoiceStore } from "@/features/promotions/giftChoiceStore";
import { useUiStore } from "@/stores/useUiStore";
import { useCartStore } from "@/stores/useCartStore";
import { showsDistinctSize } from "../utils/showsDistinctSize";
import { atLineLimit, lineLimitNote } from "../utils/lineLimit";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useAddToCart } from "../hooks/useAddToCart";
import { useBag } from "../hooks/useBag";
import { bundleTags } from "../utils/bundleTags";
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
  drawerCheckoutAmount,
  drawerBody,
  drawerCheckout,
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
  drawerLineNote,
  drawerLineTag,
  drawerLineTagStrong,
  drawerLinePrice,
  drawerLineQty,
  cartQtyLimit,
  drawerLineRemove,
  drawerLineTop,
  drawerPanel,
  drawerPanelFlash,
  drawerTotalRow,
  drawerViewLink,
} from "@/styles/cartChrome";
import { listedOfferSaving } from "@/features/promotions/utils/appliedOffers";
import { AppliedCampaigns } from "@/features/promotions/components/AppliedCampaigns";
import { LineOfferTags } from "@/features/promotions/components/LineOfferTags";

export function CartSideSheet() {
  const copy = useShopCopy();
  const open = useUiStore((s) => s.cartOpen);
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const {
    lines,
    orderedLines,
    bundleLabel,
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
  const { addToCart } = useAddToCart();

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
  // Gap 37: suggestions show the promo price like product cards (ids only once the rail loaded).
  const cardOffer = useCardOffers(recs.map((product) => product.id));

  return (
    <SideSheet
      open={open}
      onClose={() => setCartOpen(false)}
      label={copy("nav.bag")}
      className="w-full bg-transparent shadow-[-12px_0_48px_rgba(0,0,0,0.12)] sm:w-[480px] lg:w-[520px]"
    >
      <div
        className={`${drawerPanel} ${isPanelFlash || giftFlash ? drawerPanelFlash : ""}`}
        ref={panelRef}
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
        {/* Free delivery and offer progress first, under the title (QA-60, the owner: as on the
            live store, the shopper sees it before the items). */}
        {lines.length > 0 ? (
          // QA-114: the frame shows only around something. With every offer and free delivery
          // reached the rail draws nothing, and the bordered padding stood alone under the title.
          <div className="border-b border-[var(--line)] px-5 py-3 empty:hidden max-[767px]:px-4">
            <PromotionProgressRail surface="drawer" inset={false} />
          </div>
        ) : null}

        <div className={drawerBody}>
          {/* QA-118: the products that complete the offer sit right under the progress steps that ask
              for them (above the lines), as before QA-60 moved the steps to the top; below every line
              they were out of sight. A pick adds its line below, so the picks stay where they are. */}
          {lines.length > 0 ? (
            <PromotionQuickAdd surface="drawer" holdPosition />
          ) : null}
          {lines.length > 0 ? null : (
            <div className={drawerEmpty}>
              <div className={drawerEmptyHero}>
                <span className={drawerEmptyIcon} aria-hidden="true">
                  <ShoppingBag size={24} strokeWidth={1.6} />
                </span>
                <p className={drawerEmptyTitle}>{copy("cart.empty.title")}</p>
                <p className={drawerEmptyCopy}>
                  {copy("cart.empty.body")}
                </p>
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
              : orderedLines.map((line) => {
                  const bundle = bundleLabel(line);
                  return (
                    <article
                      className={drawerLine}
                      key={line.cartItemId ?? line.variantId}
                    >
                      <div className={drawerLineImg}>
                        {line.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={line.imageUrl} alt="" />
                        ) : null}
                      </div>
                      <div className={drawerLineBody}>
                        <div className={drawerLineTop}>
                          <p className={drawerLineName}>{line.title}</p>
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
                        {showsDistinctSize(line.title, line.sizeLabel) ? (
                          <p className={drawerLineMeta}><bdi>{line.sizeLabel}</bdi></p>
                        ) : null}
                        <LineOfferTags snapshot={promotions} line={line} currency={currency} className="col-span-2 mt-1" />
                        {bundle ? (
                          <p className={drawerLineNote}>
                            {bundleTags(bundle).map((tag) => (
                              <span
                                className={
                                  tag.strong ? drawerLineTagStrong : drawerLineTag
                                }
                                key={tag.text}
                              >
                                {tag.text}
                              </span>
                            ))}
                          </p>
                        ) : null}
                        <div className={drawerLineActions}>
                          <div className={drawerLineQty}>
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
                          <button
                            type="button"
                            className={drawerLineRemove}
                            onClick={() => removeLine(line)}
                            aria-label={copy("cart.line.removeNamed", { name: line.title })}
                          >
                            {copy("account.remove")}
                          </button>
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
              <GiftWithPurchase currency={currency} surface="drawer" />
            ) : null}
          </div>

          {lines.length > 0 && promotionRecs.length === 0 && recs.length ? (
            <RecommendationSection as="div" surface="cart_drawer" products={recs} className={cartRecs}>
              <h3 className={cartRecsTitle}>{copy("cart.drawer.layer")}</h3>
              <div className={cartRecsSwiper} role="list">
                {recs.map((product, recIndex) => {
                  const canAdd = Boolean(product.variantId || product.sku);
                  const pressed = addedRecs.has(product.id);
                  const offerPrice = promoPriceBelow(product.price, cardOffer(product.id).promoPrice);
                  return (
                    <article
                      className={cartRec}
                      key={product.id}
                      role="listitem"
                      data-rec-index={recIndex}
                    >
                      {product.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={product.imageUrl} alt="" />
                      ) : (
                        <span className={cartRecPh} aria-hidden="true" />
                      )}
                      <div className={cartRecCopy}>
                        <p className={cartRecName}>{product.title}</p>
                        <p className={cartRecPrice}>
                          {product.price == null ? (
                            copy("cart.unavailable.UNAVAILABLE")
                          ) : offerPrice != null ? (
                            <PromoPrice price={product.price} promoPrice={offerPrice} markdown={product.markdown} currency={product.currency} className="ms-[6px]" />
                          ) : (
                            formatMoney(product.price, product.currency)
                          )}
                        </p>
                        <p className={cartRecSize}>{copy("cart.drawer.recSize")}</p>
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
                          <Plus size={14} strokeWidth={1.6} />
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
            {/* One button: "Checkout · total" (QA-65). While the bag syncs it keeps its label and the
                last total with a moving sweep, and waits (QA-72); "View bag" is a quiet link. */}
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
              <BusyLabel fill busy={syncing} status={copy("cart.page.updating")}>
                <span>{copy("pages.title.checkout")}</span>
                {allUnavailable ? null : (
                  <>
                    <span aria-hidden="true">·</span>
                    <BusyAmount amount={amountDue} currency={currency} className={drawerCheckoutAmount} />
                  </>
                )}
              </BusyLabel>
            </LocaleLink>
            <LocaleLink className={drawerViewLink} href="/cart" onClick={() => setCartOpen(false)}>
              {copy("cart.drawer.viewBag")}
            </LocaleLink>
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

