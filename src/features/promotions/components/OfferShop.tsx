"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { PendingPrice } from "@/features/catalog/components/MarkdownPrice";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PageLoading } from "@/components/ui/PageLoading";

import { useFailureToast } from "@/components/ui/Toaster";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { formatMoney } from "@/lib/format/money";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { formatPriceText } from "@/lib/format/money";
import { BusyAmount } from "@/components/ui/BusyContent";
import { MediaImage } from "@/components/ui/MediaImage";
import { useRemoveBagLine, useSetBagLineQuantity } from "@/features/cart/hooks/useRemoveBagLine";
import { toast } from "@/components/ui/Toaster";
import { CardFactsLine } from "@/features/catalog/components/CardFactsLine";
import type { CardBottlesChoice } from "@/features/catalog/hooks/useCardBottles";
import type { ProductSummary } from "@/features/catalog/types/product";
import { CardScent } from "@/features/home/components/landing/CardScent";
import { useCartStore } from "@/stores/useCartStore";
import { cardImg, cardMedia, cardName, productTile, photoCorner } from "@/styles/productCard";
import { useOfferProductPrice, useOfferShop, type OfferShopProduct } from "../hooks/useOfferShop";
import { OfferShopBar } from "./OfferShopBar";
import { OfferDetailsView, offerHasPiecesToChoose } from "./OfferDetailsView";

/** Swiss Arabian's offer link page (/offers/[code]); logic in `useOfferShop`. */
/** A product card's pick button, unavailable and available (one style for both card layouts). */
const PICK_UNAVAILABLE = "cursor-not-allowed border-0 bg-[#efe6dc] text-[#b3a496]";
/** The offer's pieces never switch bottles on their face. */
const NO_BOTTLES: CardBottlesChoice = { choices: [], choose: () => {} };

/** An offer piece as the shop's own card reads a product, so the two draw the same lines from one code path. */
function shopCardProduct(product: OfferShopProduct, currency: string | null): ProductSummary {
  return {
    id: product.productId,
    slug: product.slug ?? "",
    title: product.title,
    price: product.amount != null ? Number(product.amount) : null,
    currency,
    formatLabel: product.formatLabel ?? null,
    targetGender: product.targetGender ?? null,
    fragranceFamilyCodes: product.fragranceFamilyCodes ?? [],
    rating: product.rating ?? null,
  };
}

const PICK_AVAILABLE = "cursor-pointer border-0 bg-copper text-white hover:bg-copper-deep";

export function OfferShop({ code }: { code: string }) {
  const t = useShopCopy();
  const offer = useOfferShop(code);
  const summaryButtonRef = useRef<HTMLButtonElement | null>(null);
  const bagLines = useCartStore((state) => state.lines);
  const removeBagLine = useRemoveBagLine();
  const setBagLineQuantity = useSetBagLineQuantity();
  // U115: a failed "add to bag" is also a toast (the line on the page stays). Before the early returns.
  useFailureToast(offer.status === "ready" && offer.addFailed ? offer.shop?.copy.add : null, { inline: true });
  if (offer.status === "loading") return <PageLoading shape="grid" />;
  if (offer.status === "error") return <p>{t("promo.shop.loadFailed")}</p>;
  if (offer.status === "missing" || !offer.shop) return <p>{t("promo.chrome.unavailable")}</p>;
  const shop = offer.shop;
  // Nothing to choose (a spend ladder, an order-wide discount): the offer explained, not a builder.
  if (!offerHasPiecesToChoose(shop.groups)) {
    return (
      <OfferDetailsView
        offer={shop.offer}
        headingClassName="[overflow-wrap:anywhere] font-[family-name:var(--font-display)] text-title-lg leading-[1.15] font-normal tracking-[-0.01em] text-[var(--ink)] max-[599px]:text-title"
        buttonClassName="inline-flex min-h-11 items-center justify-center rounded-full bg-copper px-6 text-body-sm font-medium text-white no-underline hover:bg-copper-deep"
      />
    );
  }
  const {
    productsBySku,
    currency,
    choose,
    removeSelection,
    addSelected,
    groupFilled,
    unfilled,
    ready,
    subtotal,
    savingRows,
    total,
    preview,
    pending,
  } = offer;
  const addError = offer.addFailed ? shop.copy.add : null;
  // A set bundle's pieces go "to the bundle"; another offer's (buy X get Y) to the shopper's selection.
  const addPiece = shop.offer.mechanic === "BUY_X_GET_Y" ? t("bundle.addToSelection") : t("bundle.add");
  const addedPiece = t("bundle.added");
  const soldOut = shop.copy.soldOut || t("bundle.soldOut");
  // QA-105: the header says what this offer gives and how to get it, for every mechanic
  // ("15% off · Choose any 3 pieces", "Buy 1, get 1 free · On qualifying pieces"), in the page language.
  const offerLine = [shop.offer.benefitSummary, shop.offer.qualificationSummary]
    .map((part) => part?.trim())
    .filter((part, index, parts): part is string => Boolean(part) && parts.indexOf(part) === index)
    .map((part, index, parts) => (index < parts.length - 1 ? part.replace(/[.。]$/u, "") : part))
    .join(" · ");
  const { required, picked, goneFromBag } = offer;
  // QA-108: always say what is left and what it unlocks ("Add 2 more to unlock: Save 15% on the
  // bundle"), whatever other offers show; the disabled button points here.
  // QA-116: our own wording until the quote for these very picks is back; never the last quote's
  // sentence ("Add 1 more item…") for picks it was not asked for.
  const progress =
    unfilled.length === 0
      ? (!pending && preview?.message) || t("bundle.ready")
      : // The saving is already in the title and subtitle: here only what is left (owner, 2027-01-01).
        t("bundle.moreToGo", { count: String(Math.max(required - picked, 1)) });
  const statusId = `offer-status-${code}`;
  // No amount to show yet (nothing new picked; the bag's own pieces are priced in the bag): no "0.00" rows.
  const nothingYet = !Number(total ?? 0);

  return (
    // Nothing heavier than medium on the offer page (owner's rule, app/globals.css).
    <article className="flex w-full min-w-0 flex-col pb-16 max-[899px]:pb-28" data-weight-cap="">
      {/* Not pinned (owner, 2027-01-01: it covered the products): once its button scrolls away, the slim
          bar at the foot of the screen (OfferShopBar) carries the picks, the total and the button. */}
      <div className="scroll-mt-4 py-3" data-offer-builder>
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 rounded-[8px] bg-white p-5 shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)]">
            <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h1 className="m-0 min-w-0 [overflow-wrap:anywhere] font-[family-name:var(--font-display)] text-title-lg leading-[1.15] font-normal tracking-[-0.01em] text-[#1a1a1a] max-[599px]:text-title">
                {shop.offer.publicTitle || t("bundle.title")}
              </h1>
              <p className="m-0 text-body text-[#5e5852]">
                {offerLine || t("bundle.subtitle")}
              </p>
            </header>
            <section aria-label={shop.copy.tray}>
              {/* QA-104/106: one tile per piece a group needs ("any 3 minis" = 3 tiles; a mixed set =
                  one per group), so every pick shows and each can be removed. */}
              <ol className="m-0 mt-3.5 flex list-none gap-3 overflow-x-auto p-0 pb-1">
                {offer.trayPlaces.map(({ group, bagPiece, chosen, index, current }) => {
                  const product = chosen
                    ? productsBySku.get(`${group.id}:${chosen.sku}`)
                    : undefined;
                  if (bagPiece) {
                    return (
                      <li key={`${group.id}:${index}`} className="relative w-[5.75rem] shrink-0 min-[560px]:w-[7.25rem]" data-in-bag={bagPiece.sku}>
                        <button
                          type="button"
                          className="relative block w-full cursor-pointer border-0 bg-transparent p-0 text-inherit"
                          onClick={offer.openBag}
                          aria-label={`${bagPiece.name ?? bagPiece.sku}, ${t("bundle.inYourBag")}. ${t("bundle.changeInBag")}`}
                        >
                          <span className={`${productTile} grid size-[5.75rem] place-items-center min-[560px]:size-[7.25rem]`}>
                            {bagPiece.imageUrl ? (
                              <MediaImage className="h-full w-full object-contain" src={bagPiece.imageUrl} alt="" width={96} height={96} />
                            ) : null}
                          </span>
                        </button>
                        {/* A piece already in the bag counts towards the set; it can be taken out here too,
                            like a chosen piece (owner, 2026-12-18: "no way to remove it"). */}
                        {bagLineOf(bagLines, bagPiece) ? (
                          <button
                            type="button"
                            className="absolute top-1 end-1 z-[1] grid size-5 cursor-pointer place-items-center rounded-full border-0 bg-white/90 p-0 text-[#1c1917]"
                            aria-label={t("bundle.removeOne", { name: bagPiece.name ?? bagPiece.sku })}
                            onClick={() => {
                              const line = bagLineOf(bagLines, bagPiece);
                              if (!line) return;
                              // The place empties, as the shopper expects: with more of this bottle in the bag
                              // than the set uses, taking one out changed nothing here (owner, 2027-01-01).
                              const inSet = offer.trayPlaces.filter((place) => place.bagPiece?.sku === bagPiece.sku).length;
                              const left = Math.max(0, Math.min(line.quantity, inSet) - 1);
                              const name = titleWords(bagPiece.name ?? bagPiece.sku);
                              if (left === 0) removeBagLine(line);
                              else setBagLineQuantity(line, left);
                              toast(
                                left === 0
                                  ? t("cart.unavailable.removed", { name })
                                  : t("bundle.leftInBag", { name, count: String(left) }),
                                "success",
                              );
                            }}
                          >
                            <svg viewBox="0 0 20 20" className="size-2.5" fill="none" aria-hidden="true">
                              <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.8" />
                            </svg>
                          </button>
                        ) : null}
                        <p className="m-0 mt-2 line-clamp-2 min-h-[2lh] text-center text-caption leading-snug text-[var(--ink)]">
                          {bagPiece.name ? titleWords(bagPiece.name) : bagPiece.sku}
                        </p>
                      </li>
                    );
                  }
                  return (
                    <li key={`${group.id}:${index}`} className="w-[5.75rem] shrink-0 min-[560px]:w-[7.25rem]">
                      {chosen ? (
                        <div className="relative">
                          <span className={`${productTile} grid size-[5.75rem] place-items-center min-[560px]:size-[7.25rem]`}>
                            {product?.image ? (
                              <MediaImage
                                className="h-full w-full object-contain"
                                src={product.image}
                                alt=""
                                width={96}
                                height={96}
                              />
                            ) : null}
                          </span>
                          <button
                            type="button"
                            className="absolute top-1 end-1 grid size-5 cursor-pointer place-items-center rounded-full border-0 bg-white/90 p-0 text-[#1c1917]"
                            aria-label={t("bundle.removeOne", { name: product?.title ?? chosen.sku })}
                            onClick={() =>
                              removeSelection(group.id, chosen.sku)
                            }
                          >
                            <svg
                              viewBox="0 0 20 20"
                              className="size-2.5"
                              fill="none"
                              aria-hidden="true"
                            >
                              <path
                                d="M5 5l10 10M15 5 5 15"
                                stroke="currentColor"
                                strokeWidth="1.8"
                              />
                            </svg>
                          </button>
                        </div>
                      ) : (
                        <a
                          href={`#offer-group-${group.id}`}
                          className="block text-inherit no-underline"
                        >
                          <span
                            className={`grid size-[5.75rem] place-items-center min-[560px]:size-[7.25rem] ${photoCorner} text-[var(--copper)] transition-colors ${current ? "bg-[var(--cream-2)]" : "bg-[var(--cream)]"}`}
                          >
                            <svg
                              viewBox="0 0 20 20"
                              className="size-5"
                              fill="none"
                              aria-hidden="true"
                            >
                              <path
                                d="M10 4.5v11M4.5 10h11"
                                stroke="currentColor"
                                strokeWidth="1.4"
                              />
                            </svg>
                          </span>
                        </a>
                      )}
                      {/* QA-116b: always two lines tall. An empty place ("Choose MINI", one line) becoming a picked
                          product (its name, up to two) made the tray one line taller and moved the page. */}
                      <p className="m-0 mt-2 line-clamp-2 min-h-[2lh] text-center text-caption leading-snug text-[#3d3834]">
                        {product ? titleWords(product.title) : group.name}
                      </p>
                    </li>
                  );
                })}
              </ol>
              {goneFromBag.map((line) => (
                <p key={line.sku} className="m-0 mt-2 text-label text-copper" role="status">
                  {t("bundle.bagPieceGone", { name: line.name ?? line.sku })}{" "}
                  <button
                    type="button"
                    className="cursor-pointer border-0 bg-transparent p-0 font-medium text-inherit underline underline-offset-2"
                    onClick={offer.openBag}
                  >
                    {t("bundle.changeInBag")}
                  </button>
                </p>
              ))}
            </section>
          </div>
          <aside className="flex flex-col rounded-[8px] bg-white p-5 shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)]">
            <div className="flex items-baseline justify-between gap-3 text-label text-[var(--ink-2)]">
              {/* O1: with pieces already in the bag, the amounts are the bag plus the picks. */}
              <span className={nothingYet ? "invisible" : undefined}>{preview?.includesBag ? t("bundle.yourBagRow") : t("bundle.initialPrice")}</span>
              <span className={nothingYet ? "invisible" : undefined} aria-hidden={nothingYet || undefined}>
                <BusyAmount amount={subtotal} currency={currency} busy={pending} />
              </span>
            </div>
            {savingRows.length > 0 ? (
              savingRows.map((row) => (
                <div
                  key={row.kind}
                  className="mt-2 flex items-baseline justify-between gap-3 text-label font-medium text-copper"
                >
                  {/* A short name: the offer's own line is in the title and subtitle beside it. */}
                  <span className="min-w-0">{t("bundle.saving")}</span>
                  <span dir="ltr" className="shrink-0 whitespace-nowrap">
                    −{row.amount != null ? (
                      <BusyAmount amount={row.amount} currency={currency} busy={pending} />
                    ) : (
                      formatPriceText(row.text)
                    )}
                  </span>
                </div>
              ))
            ) : null}
            <p id={statusId} className="m-0 mt-3 text-label leading-normal text-[var(--ink-2)]" aria-live="polite" aria-busy={pending}>
              {progress}
            </p>
            <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-[var(--line)] pt-4 text-body font-medium text-[var(--ink)]">
              <span className={nothingYet ? "invisible" : undefined}>{t("bundle.total")}</span>
              <span className={nothingYet ? "invisible" : undefined} aria-hidden={nothingYet || undefined}>
                <BusyAmount amount={total} currency={currency} busy={pending} />
              </span>
            </div>
            {addError ? (
              <p className="m-0 mt-2 text-label text-copper" role="alert">
                {addError}
              </p>
            ) : null}
            <button
              className={`mt-4 flex min-h-11 w-full items-center justify-center rounded-full border-0 px-3 text-body-sm font-medium whitespace-nowrap text-white ${ready ? "cursor-pointer bg-copper hover:bg-copper-deep" : "cursor-not-allowed bg-black/[0.08] text-black/40!"}`}
              ref={summaryButtonRef}
              data-offer-add
              type="button"
              disabled={!ready}
              aria-describedby={statusId}
              onClick={addSelected}
            >
              {shop.copy.add}
            </button>
          </aside>
        </div>
      </div>

      <ScrollToOpenGroup groups={shop.groups.map((group) => ({ id: group.id, full: groupFilled(group) }))} />
      <div className="mt-6 flex min-w-0 flex-col gap-8">
        {shop.groups.map((group) => {
          const full = groupFilled(group);
          return (
            <OfferGroupSection
              key={group.id}
              id={group.id}
              name={group.name}
              full={full}
              othersOpen={shop.groups.some((other) => other.id !== group.id && !groupFilled(other))}
            >
              <ul
                className="m-0 mt-4 grid list-none grid-cols-2 gap-x-3 gap-y-6 p-0 min-[900px]:grid-cols-4"
                role="list"
              >
                {group.products.map((product) => {
                  const count = offer.pickedCount(group.id, product.sku);
                  const selected = count > 0;
                  // QA-117: in a group of several pieces a product can be picked again; its card shows
                  // how many are in the bundle from the first pick, with − and +.
                  const repeats = group.selectionMode === "many" && (group.requiredQuantity ?? 2) > 1;
                  const locked = full && !selected;
                  const disabled = !product.inStock || locked;
                  const label = !product.inStock
                    ? soldOut
                    : selected
                      ? addedPiece
                      : addPiece;
                  return (
                    <li key={product.sku} className="flex min-w-0 flex-col">
                      {product.slug ? (
                        <LocaleLink
                          className="text-inherit no-underline"
                          href={`/products/${product.slug}`}
                        >
                          <span className={`${cardMedia} relative block`}>
                            {product.image ? (
                              <MediaImage
                                className={cardImg}
                                src={product.image}
                                alt=""
                                width={240}
                                height={240}
                              />
                            ) : null}
                            {/* The shop card's own line at the photo's foot: "EDP · Men · 100ML". */}
                            <CardFactsLine product={shopCardProduct(product, currency)} bottles={NO_BOTTLES} />
                          </span>
                          <span className="mt-2.5 block">
                            <CardScent codes={product.fragranceFamilyCodes} rating={product.rating} />
                          </span>
                          <span className={`block ${cardName}`}>{titleWords(product.title)}</span>
                        </LocaleLink>
                      ) : (
                        <div>
                          <span className={`${cardMedia} relative block`}>
                            {product.image ? (
                              <MediaImage
                                className={cardImg}
                                src={product.image}
                                alt=""
                                width={240}
                                height={240}
                              />
                            ) : null}
                            {/* The shop card's own line at the photo's foot: "EDP · Men · 100ML". */}
                            <CardFactsLine product={shopCardProduct(product, currency)} bottles={NO_BOTTLES} />
                          </span>
                          <span className="mt-2.5 block">
                            <CardScent codes={product.fragranceFamilyCodes} rating={product.rating} />
                          </span>
                          <span className={`block ${cardName}`}>{titleWords(product.title)}</span>
                        </div>
                      )}
                      <div className="mt-auto">
                        <OfferPiecePrice product={product} currency={currency} />
                        {repeats ? (
                          // QA-117/QA-116 focus: in a group of several pieces the add button is ONE element
                          // that becomes the stepper's "+" after the first pick, so focus and the reader's
                          // place stay on it (it was swapped for a new stepper and focus fell to <body>).
                          <div
                            className={`mt-3 flex min-h-9 w-full items-center rounded-full ${
                              selected ? "justify-between border border-copper bg-white text-copper" : ""
                            }`}
                          >
                            {selected ? (
                              <button
                                key="minus"
                                type="button"
                                className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-body text-copper"
                                aria-label={t("bundle.removeOne", { name: product.title })}
                                onClick={() => removeSelection(group.id, product.sku)}
                              >
                                −
                              </button>
                            ) : null}
                            {selected ? (
                              <span key="count" className="min-w-0 truncate text-label font-medium" aria-live="polite">
                                {t("bundle.inBundle", { count })}
                              </span>
                            ) : null}
                            <button
                              key="add"
                              type="button"
                              className={
                                selected
                                  ? "grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-body text-copper aria-disabled:cursor-not-allowed aria-disabled:opacity-35"
                                  : `inline-flex min-h-9 w-full items-center justify-center rounded-full px-3 text-label font-medium ${
                                      disabled
                                        ? PICK_UNAVAILABLE
                                        : PICK_AVAILABLE
                                    }`
                              }
                              aria-label={selected ? t("bundle.addOne", { name: product.title }) : undefined}
                              // Once picked, a full group's "+" is aria-disabled, not disabled: a disabled button
                              // drops focus to <body> on the pick that fills the group (Sapil found it).
                              disabled={selected ? undefined : disabled}
                              aria-disabled={selected && (full || !product.inStock) ? true : undefined}
                              aria-describedby={selected && (full || !product.inStock) ? statusId : undefined}
                              onClick={() => {
                                if (selected && (full || !product.inStock)) return;
                                choose(group, product);
                              }}
                            >
                              {selected ? "+" : label}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className={`mt-3 inline-flex min-h-9 w-full items-center justify-center rounded-full px-3 text-label font-medium ${
                              selected
                                ? "cursor-pointer border border-copper bg-white text-copper"
                                : disabled
                                  ? PICK_UNAVAILABLE
                                  : PICK_AVAILABLE
                            }`}
                            aria-pressed={selected}
                            disabled={disabled}
                            onClick={() =>
                              selected
                                ? removeSelection(group.id, product.sku)
                                : choose(group, product)
                            }
                          >
                            {label}
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </OfferGroupSection>
          );
        })}
      </div>
      <OfferShopBar
        summaryButtonRef={summaryButtonRef}
        picked={t("bundle.picked", { picked, required })}
        pickedCount={picked}
        total={total}
        busy={pending}
        currency={currency}
        label={shop.copy.add}
        ready={ready}
        statusId={statusId}
        onAdd={addSelected}
      />
    </article>
  );
}

/**
 * An offer piece's price: this shopper's price by the one rule (D56), with what it was struck, or
 * the API's own price text when the amount or currency is not known.
 */
function OfferPiecePrice({ product, currency }: { product: OfferShopProduct; currency: string | null }) {
  const t = useShopCopy();
  const price = useOfferProductPrice(product, currency);
  if ("text" in price) {
    return price.text ? <p className="m-0 mt-2 text-label font-medium text-copper">{price.text}</p> : null;
  }
  return (
    <p className="m-0 mt-2 text-label font-medium text-copper" data-offer-piece-price>
      {price.pending ? <PendingPrice text={formatMoney(price.now, price.currency)} /> : <bdi dir="ltr">{formatMoney(price.now, price.currency)}</bdi>}
      {price.was != null && !price.pending ? (
        <s className="ms-[6px] font-medium text-[var(--ink-2)]">
          <span className="sr-only">{t("catalog.markdown.wasPrice")} </span>
          <bdi dir="ltr">{formatMoney(price.was, price.currency)}</bdi>
        </s>
      ) : null}
    </p>
  );
}

/** The bag line of a piece the offer counts as already in the bag: by its sku (a server line's
 * variant id), else by its product. */
function bagLineOf<L extends { variantId: string; productId?: string }>(
  lines: L[],
  piece: { sku: string; productId: string | null },
): L | undefined {
  const sku = piece.sku.trim().toUpperCase();
  return (
    lines.find((line) => line.variantId.trim().toUpperCase() === sku) ??
    (piece.productId ? lines.find((line) => line.productId === piece.productId) : undefined)
  );
}

/**
 * One group of the set. A group the bag already fills folds to one line with "Done" and "Change" (owner, 2027-01-01: a screen of disabled buttons read as broken);
 * an open group shows its pieces.
 */
function OfferGroupSection({
  id,
  name,
  full,
  othersOpen,
  children,
}: {
  id: string;
  name: string;
  full: boolean;
  /** Another group still needs a piece (the page moves on to it when this one fills). */
  othersOpen: boolean;
  children: ReactNode;
}) {
  const t = useShopCopy();
  const [reopened, setReopened] = useState(false);
  const [fullOnArrival] = useState(full);
  // A filled group folds when it was filled on arrival, or when the page can move on to another open
  // group (ScrollToOpenGroup takes focus there). The last group the shopper fills stays open, so the
  // button they pressed keeps its place and focus while the summary asks to add the set.
  const folded = full && !reopened && (fullOnArrival || othersOpen);
  return (
    <section
      id={`offer-group-${id}`}
      aria-label={name}
      className="scroll-mt-4"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 tabIndex={-1} className="m-0 font-[family-name:var(--font-display)] text-title font-normal text-[var(--ink)] outline-none">{name}</h2>
        {full ? (
          <>
            <span className="inline-flex items-center gap-1 rounded-full bg-[rgb(46_107_63/0.1)] px-2.5 py-0.5 text-label font-medium text-[var(--sa-action-success)]">
              {t("bundle.groupDone")}
            </span>
            <button
              type="button"
              className="cursor-pointer border-0 bg-transparent p-0 text-label font-medium text-[var(--copper)] underline underline-offset-4"
              aria-expanded={!folded}
              onClick={() => setReopened((open) => !open)}
            >
              {folded ? t("bundle.changePick") : t("bundle.hidePieces")}
            </button>
          </>
        ) : null}
      </div>
      {folded ? null : children}
    </section>
  );
}

/**
 * Takes the shopper to the group that still needs a piece: on arrival when the bag already fills
 * the first ones, and after each pick that fills a group (owner, 2027-01-01).
 */
function ScrollToOpenGroup({ groups }: { groups: { id: string; full: boolean }[] }) {
  const filled = groups.filter((group) => group.full).length;
  const before = useRef<number | null>(null);
  // The latest groups, read when the move happens; the move itself runs only when the count changes
  // (a new array every render must not cancel a move in progress).
  const latest = useRef(groups);
  useEffect(() => {
    latest.current = groups;
  }, [groups]);
  useEffect(() => {
    const was = before.current;
    before.current = filled;
    // On arrival only when something is already filled; later, when a pick fills one more.
    if (was === null ? filled === 0 : filled <= was) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
    // Once the group above has folded and the page has settled.
    window.setTimeout(() => {
      const next = latest.current.find((group) => !group.full);
      if (!next) {
        // The set is complete: back to the summary, its button ready to press (owner, 2027-01-01).
        // On a phone the builder stacks, so this is the tray with the summary under it.
        if (was === null) return;
        document.querySelector("[data-offer-builder]")?.scrollIntoView({ behavior, block: "start" });
        document.querySelector<HTMLElement>("[data-offer-add]")?.focus({ preventScroll: true });
        return;
      }
      const target = document.getElementById(`offer-group-${next.id}`);
      if (!target) return;
      target.scrollIntoView({ behavior, block: "start" });
      // After a pick, the pressed button may have folded away: the reader goes on with the next group.
      if (was !== null) target.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    }, 80);
  }, [filled]);
  return null;
}
