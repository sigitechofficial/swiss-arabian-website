"use client";

import { PendingPrice } from "@/features/catalog/components/MarkdownPrice";
import { useRef } from "react";
import { useFailureToast } from "@/components/ui/Toaster";
import { formatPriceText } from "@/lib/format/money";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { usePinnedCheckoutBar } from "@/hooks/usePinnedCheckoutBar";
import { BusyAmount, BusyLabel } from "@/components/ui/BusyContent";
import { MediaImage } from "@/components/ui/MediaImage";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import { useOfferProductPrice, useOfferShop, type OfferShopProduct } from "@/features/promotions/hooks/useOfferShop";
import { OfferDetailsView, offerHasPiecesToChoose } from "@/features/promotions/components/OfferDetailsView";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Button, EYEBROW, ProductCard, Serif, SummaryRow, Wrap, cx } from "../../ui";
import { SapilLink, SapilSkeleton, useSapilMoney } from "../../components/commerce/shared";
import { SapilStatePanel } from "../../components/states/SapilStatePanel";
import { buttonClass } from "../../ui/Button";
import { sapilMoneyOptions } from "../../components/shared/money";

function OfferSkeleton({ label }: { label: string }) {
  return (
    <Wrap as="section" className="w-full pt-[40px] pb-[88px]" aria-busy="true" aria-label={label}>
      <SapilSkeleton className="h-[14px] w-[140px]" />
      <SapilSkeleton className="mt-[18px] h-[72px] w-[60%]" />
      <SapilSkeleton className="mt-[32px] h-[160px] w-full !rounded-[24px]" />
      <div className="mt-[40px] grid grid-cols-4 gap-[24px] max-900:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <SapilSkeleton key={i} className="aspect-[1/1.5] !rounded-[18px] !bg-sapil-p-peach" />
        ))}
      </div>
    </Wrap>
  );
}

/**
 * Sapil's offer link page (/offers/[code]): the bundle builder in the v9
 * system: the offer's own name and what it gives (QA-105), a tray with one tile per piece the
 * offer needs (QA-104/106), this offer's own saving and total with an always-visible "Add N more to
 * unlock" line (QA-108), one "add bundle to bag" button, then each group as a v9 product grid. On
 * phones and tablets a bottom bar keeps the count, total and button while the box is off screen
 * (QA-108; it replaced a sticky block 385px tall at 375). The rules are Swiss Arabian's OfferShop's;
 * logic is shared (`useOfferShop`); prices, savings and totals come from the API.
 */
export function SapilOfferPage({ code }: { code: string }) {
  const t = useSapilCopy();
  const money = useSapilMoney();
  const offer = useOfferShop(code);
  const shared = useShopCopy();
  // A set bundle's pieces go "to the bundle"; another offer's (buy X get Y) to the shopper's selection.
  const addPiece =
    offer.status === "ready" && offer.shop?.offer.mechanic === "BUY_X_GET_Y" ? t("offers.addToSelection") : t("offers.add");
  const locale = useShopLocale();
  const boxButtonRef = useRef<HTMLDivElement>(null);
  // Phones / tablets: the bar shows while the box's own button is out of view (shared rule).
  const barShown = usePinnedCheckoutBar({
    stackedQuery: "(max-width: 900px)",
    summaryButtonRef: boxButtonRef,
    ready: offer.status === "ready" && Boolean(offer.shop),
    barHeight: 72,
  });
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(offer.status === "ready" && offer.addFailed ? t("offers.addFailed") : null, { inline: true });

  if (offer.status === "loading") return <OfferSkeleton label={t("offers.loading")} />;
  if (offer.status === "error") {
    return (
      <SapilStatePanel
        title={t("offers.errorTitle")}
        accent={t("offers.errorAccent")}
        lead={t("common.loadFailed")}
        actions={<Button onClick={() => window.location.reload()}>{t("common.tryAgain")}</Button>}
      />
    );
  }
  if (offer.status === "missing" || !offer.shop) {
    return (
      <SapilStatePanel
        title={t("offers.missingTitle")}
        accent={t("offers.missingAccent")}
        lead={t("offers.missingLead")}
        actions={
          <Button href="/products" LinkComponent={SapilLink}>
            {t("offers.shopAll")}
          </Button>
        }
      />
    );
  }

  const shop = offer.shop;
  // Nothing to choose (a spend ladder, an order-wide discount): the offer explained, not a builder.
  if (!offerHasPiecesToChoose(shop.groups)) {
    return (
      <Wrap as="section" className="w-full pt-[40px] pb-[88px]">
        <OfferDetailsView
          offer={shop.offer}
          headingClassName="font-sapil-display !font-[400] text-[clamp(40px,5vw,72px)] !leading-[1] !tracking-[-.01em]"
          buttonClassName={buttonClass("dark")}
        />
      </Wrap>
    );
  }
  const currency = shop.offer.currencyCode || offer.currency;
  // QA-105: what this offer gives and how to get it, the server's words in the page's language
  // ("15% off · Choose any 3 pieces"); a sentence's full stop goes before the "·".
  const offerLine = [shop.offer.benefitSummary, shop.offer.qualificationSummary]
    .map((part) => part?.trim())
    .filter((part, index, parts): part is string => Boolean(part) && parts.indexOf(part) === index)
    .map((part, index, parts) => (index < parts.length - 1 ? part.replace(/[.。]$/u, "") : part))
    .join(" · ");
  // QA-104: progress counts pieces, not the admin's group names; O1: the bag's pieces count too.
  const { required, picked, goneFromBag } = offer;
  // QA-108: always say what is left and what it unlocks; the disabled button points here.
  const progress =
    offer.unfilled.length === 0
      ? // QA-116: our own wording until the quote for these very picks is back, never the last
        // quote's sentence for picks it was not asked for.
        (!offer.pending && offer.preview?.message) || shared("bundle.ready")
      : shared("bundle.addMore", { count: Math.max(required - picked, 1), offer: shop.offer.badge || shop.offer.publicTitle });
  const statusId = `offer-status-${code}`;
  // While the quote for the current picks is on its way the last figures stay, with a sweep (QA-116).
  const amount = (value: number | null) => (
    <BusyAmount amount={value} currency={currency} busy={offer.pending} format={(n, c) => money(n, c)} />
  );
  // One tile per piece each group needs ("any 3" = 3 tiles), so every pick shows and can be removed.
  // One tile per piece each group needs (shared with every brand: `offer.trayPlaces`).
  const tiles = offer.trayPlaces;

  return (
    <Wrap as="section" className="w-full pt-[40px] pb-[88px] max-900:pt-[24px]">
      <header className="max-w-[760px]">
        <p className={EYEBROW}>{shop.offer.badge || t("offers.eyebrow")}</p>
        <h1 className="font-sapil-display !font-[400] text-[clamp(40px,5vw,72px)] !leading-[1] !tracking-[-.01em] mt-[14px] mb-[16px]">
          {shop.offer.publicTitle ? (
            shop.offer.publicTitle
          ) : (
            <>
              {t("offers.title")} <Serif>{t("offers.accent")}</Serif>
            </>
          )}
        </h1>
        <p className="text-[17px] text-sapil-ink-2 max-w-[52ch]">{offerLine || shop.offer.shortMessage || t("offers.lead")}</p>
      </header>

      <div className="mt-[28px]">
        <div className="grid items-stretch gap-[16px] grid-cols-[minmax(0,1fr)_320px] max-900:grid-cols-[minmax(0,1fr)]">
          <section
            aria-label={t("offers.tray")}
            className="rounded-[24px] bg-[linear-gradient(120deg,var(--sapil-p-pink)_0%,var(--sapil-p-peach)_60%,var(--sapil-p-butter)_100%)] px-[20px] py-[18px]"
          >
            <ol className="list-none flex gap-[12px] overflow-x-auto">
              {tiles.map(({ group, bagPiece, chosen, index, current }) => {
                const product = chosen ? offer.productsBySku.get(`${group.id}:${chosen.sku}`) : undefined;
                const image = product?.image ? resolveCatalogImageUrl(product.image) : "";
                if (bagPiece) {
                  const bagImage = bagPiece.imageUrl ? resolveCatalogImageUrl(bagPiece.imageUrl) : "";
                  return (
                    <li key={`${group.id}:${index}`} className="w-[104px] shrink-0 max-[559px]:w-[92px]" data-in-bag={bagPiece.sku}>
                      <button
                        type="button"
                        className="relative block w-full"
                        onClick={offer.openBag}
                        aria-label={`${bagPiece.name ?? bagPiece.sku}, ${shared("bundle.inYourBag")}. ${shared("bundle.changeInBag")}`}
                      >
                        <span className="relative grid size-[104px] place-items-center overflow-hidden rounded-[16px] border-2 border-sapil-white bg-sapil-white max-[559px]:size-[92px]">
                          {bagImage ? <MediaImage src={bagImage} alt="" fill sizes="104px" className="object-contain p-[8px]" /> : null}
                        </span>
                        <span className="absolute inset-x-[6px] bottom-[6px] rounded-full bg-sapil-accent px-[6px] py-[2px] text-center text-[11px] leading-[1.3] font-[600] text-sapil-white">
                          {shared("bundle.inYourBag")}
                        </span>
                      </button>
                      <p className="mt-[8px] min-h-[2lh] text-center text-[12px] leading-[1.3] line-clamp-2">{bagPiece.name ?? bagPiece.sku}</p>
                    </li>
                  );
                }
                return (
                  <li key={`${group.id}:${index}`} className="w-[104px] shrink-0 max-[559px]:w-[92px]">
                    {chosen ? (
                      <div className="relative">
                        <span className="relative grid size-[104px] place-items-center overflow-hidden rounded-[16px] bg-sapil-white max-[559px]:size-[92px]">
                          {image ? <MediaImage src={image} alt="" fill sizes="104px" className="object-contain p-[8px]" /> : null}
                        </span>
                        <button
                          type="button"
                          className="absolute top-[6px] end-[6px] grid size-[24px] place-items-center rounded-full bg-sapil-white text-sapil-ink shadow-sapil hover:text-sapil-sale"
                          aria-label={shared("bundle.removeOne", { name: product?.title ?? chosen.sku })}
                          onClick={() => offer.removeSelection(group.id, chosen.sku)}
                        >
                          <svg viewBox="0 0 20 20" className="size-[10px]" fill="none" aria-hidden="true">
                            <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.8" />
                          </svg>
                        </button>
                      </div>
                    ) : (
                      <a
                        href={`#offer-group-${group.id}`}
                        className={cx(
                          "grid size-[104px] place-items-center rounded-[16px] border-2 border-dashed bg-sapil-white/60 text-sapil-muted max-[559px]:size-[92px]",
                          current ? "border-sapil-accent text-sapil-accent" : "border-sapil-line-2",
                        )}
                      >
                        <span className="sr-only">{t("offers.choose", { group: group.name })}</span>
                        <svg viewBox="0 0 20 20" className="size-[20px]" fill="none" aria-hidden="true">
                          <path d="M10 4.5v11M4.5 10h11" stroke="currentColor" strokeWidth="1.6" />
                        </svg>
                      </a>
                    )}
                    {/* Always two lines tall: an empty place becoming a picked name must not move the page (QA-116b). */}
                    <p className="mt-[8px] min-h-[2lh] text-center text-[12px] leading-[1.3] line-clamp-2" aria-hidden={!chosen}>
                      {product?.title ?? group.name}
                    </p>
                  </li>
                );
              })}
            </ol>
            {goneFromBag.map((line) => (
              <p key={line.sku} className="mt-[10px] text-[13px] text-sapil-ink" role="status">
                {shared("bundle.bagPieceGone", { name: line.name ?? line.sku })}{" "}
                <button type="button" className="font-[600] underline underline-offset-2" onClick={offer.openBag}>
                  {shared("bundle.changeInBag")}
                </button>
              </p>
            ))}
          </section>
          <aside className="flex flex-col rounded-[24px] bg-sapil-white p-[20px] shadow-sapil">
            {/* QA-116b: one shape from the first load (rows with placeholder bars until the first quote,
                the saving row's place kept, a two-line status), so a pick never changes the box's height
                and moves the products under it. */}
            {/* O1: with pieces already in the bag, the amounts are the bag plus the picks. */}
            <SummaryRow label={offer.preview?.includesBag ? shared("bundle.yourBagRow") : t("offers.initial")} value={amount(offer.subtotal)} />
            {offer.savingRows.length > 0 ? (
              // This offer's own saving only; other offers apply in the bag (QA-108).
              offer.savingRows.map((row) => (
                <SummaryRow
                  key={row.kind}
                  variant="save"
                  label={shop.offer.badge || shop.copy.saving || t("offers.saving")}
                  value={
                    <span dir="ltr">
                      −{row.amount != null ? amount(row.amount) : formatPriceText(row.text, sapilMoneyOptions(locale))}
                    </span>
                  }
                />
              ))
            ) : (
              <div aria-hidden="true" className="invisible">
                <SummaryRow variant="save" label={shop.offer.badge || t("offers.saving")} value={<span dir="ltr">−{amount(null)}</span>} />
              </div>
            )}
            <p
              id={statusId}
              aria-live="polite"
              aria-busy={offer.pending}
              className="my-[6px] min-h-[2lh] text-[13px] leading-[1.4] text-sapil-ink-2"
            >
              {progress}
            </p>
            <SummaryRow variant="total" label={t("offers.total")} value={amount(offer.total)} />
            {offer.addFailed ? (
              <p role="alert" className="text-[13px] text-sapil-sale mb-[8px]">
                {t("offers.addFailed")}
              </p>
            ) : null}
            {/* One line, whatever the language (QA-105). */}
            <div ref={boxButtonRef} className="mt-auto">
              <Button
                className="w-full whitespace-nowrap tracking-[.04em]"
                disabled={!offer.ready}
                aria-describedby={statusId}
                onClick={() => void offer.addSelected()}
              >
                {offer.adding ? t("offers.adding") : t("offers.addAll")}
              </Button>
            </div>
          </aside>
        </div>
      </div>

      <div className="mt-[40px] flex flex-col gap-[56px]">
        {shop.groups.map((group, index) => {
          const full = offer.groupFilled(group);
          return (
            <section
              key={group.id}
              id={`offer-group-${group.id}`}
              aria-labelledby={`offer-group-${group.id}-title`}
              className="scroll-mt-[260px] max-900:scroll-mt-[340px]"
            >
              <p className={EYEBROW}>{full ? t("offers.full") : t("offers.step", { number: index + 1 })}</p>
              <h2
                id={`offer-group-${group.id}-title`}
                className="font-sapil-sans font-[700] text-[28px] leading-[1.15] tracking-[-.02em] mt-[8px] mb-[20px]"
              >
                {group.name}
              </h2>
              <ul className="list-none grid grid-cols-4 gap-x-[24px] gap-y-[36px] max-900:grid-cols-2 max-900:gap-x-[12px]">
                {group.products.map((product) => {
                  const count = offer.pickedCount(group.id, product.sku);
                  const selected = count > 0;
                  const disabled = !product.inStock || (full && !selected);
                  // QA-117 (owner: "Yes, allow repeats"): in a group of several pieces a product can be
                  // picked again; its card shows how many are in the bundle from the first pick, with − and +.
                  const repeats = group.selectionMode === "many" && (group.requiredQuantity ?? 2) > 1;
                  return (
                    <li key={product.sku} className="flex min-w-0 flex-col">
                      <ProductCard
                        name={product.title}
                        href={product.slug ? `/products/${product.slug}` : `#offer-group-${group.id}`}
                        image={product.image ? resolveCatalogImageUrl(product.image) : ""}
                        tile="sand"
                        quickLabel={t("product.shopNow")}
                        viewLabel={t("product.viewProduct", { name: product.title })}
                        price={<OfferPiecePrice product={product} currency={currency} />}
                        badge={product.inStock ? undefined : t("offers.soldOut")}
                        LinkComponent={SapilLink}
                      />
                      {repeats ? (
                        // One control per card whose add button is the same element before and after the
                        // first pick (it becomes the stepper's "+"), so keyboard focus stays on it and the
                        // page doesn't move (tester on dev: a swapped-in stepper dropped focus to <body> and
                        // scrolled 78px). The − and the count join it once the product is in the bundle.
                        <div
                          className={cx(
                            "mt-[12px] flex h-[44px] w-full items-center justify-between",
                            selected && "rounded-full border border-sapil-accent bg-sapil-white text-sapil-accent",
                          )}
                        >
                          {selected ? (
                            <button
                              type="button"
                              className="grid size-[44px] shrink-0 place-items-center rounded-full text-[18px] leading-none hover:bg-sapil-accent-soft"
                              aria-label={shared("bundle.removeOne", { name: product.title })}
                              onClick={() => offer.removeSelection(group.id, product.sku)}
                            >
                              −
                            </button>
                          ) : null}
                          {selected ? (
                            <span className="min-w-0 truncate text-[13px] font-[600]" aria-live="polite">
                              {shared("bundle.inBundle", { count })}
                            </span>
                          ) : null}
                          <button
                            type="button"
                            className={cx(
                              selected
                                ? "grid size-[44px] shrink-0 place-items-center rounded-full text-[18px] leading-none hover:bg-sapil-accent-soft aria-disabled:cursor-not-allowed aria-disabled:opacity-35 aria-disabled:hover:bg-transparent"
                                : cx(buttonClass("add"), "w-full disabled:opacity-50 disabled:cursor-not-allowed"),
                            )}
                            aria-label={selected ? shared("bundle.addOne", { name: product.title }) : undefined}
                            // Once picked, a full group makes the "+" aria-disabled, not disabled: a disabled
                            // button drops keyboard focus to the page (the 3rd pick lost focus on dev).
                            aria-disabled={selected && (full || !product.inStock) ? true : undefined}
                            // Says why it does nothing: the box's status ("Your selection is ready to add.").
                            aria-describedby={selected && (full || !product.inStock) ? statusId : undefined}
                            disabled={selected ? undefined : disabled}
                            onClick={() => {
                              if (selected && (full || !product.inStock)) return;
                              offer.choose(group, product);
                            }}
                          >
                            {selected ? "+" : !product.inStock ? t("offers.soldOut") : addPiece}
                          </button>
                        </div>
                      ) : (
                        <Button
                          variant="add"
                          done={selected}
                          className="mt-[12px] w-full disabled:opacity-50 disabled:cursor-not-allowed"
                          aria-pressed={selected}
                          disabled={disabled}
                          onClick={() =>
                            selected ? offer.removeSelection(group.id, product.sku) : offer.choose(group, product)
                          }
                        >
                          {!product.inStock ? t("offers.soldOut") : selected ? t("offers.added") : addPiece}
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      {barShown ? (
        <div
          data-sapil="offer-bar"
          className="below-bar-fill [--below-bar:var(--sapil-white)] fixed inset-x-0 bottom-0 z-[60] flex items-center gap-[12px] border-t border-sapil-line bg-[rgba(255,253,250,.96)] px-[16px] pt-[12px] pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(60,45,30,.25)] backdrop-blur"
        >
          <p className="flex shrink-0 flex-col leading-tight">
            {/* Re-mounted on each pick, so the count pulses once (no pulse with reduced motion). */}
            <span key={picked} className="text-[12px] font-[700] text-sapil-accent motion-safe:animate-sapil-bump">
              {shared("bundle.picked", { picked, required })}
            </span>
            {offer.total != null && currency ? (
              <span className="text-[16px] font-[700] tabular-nums">{amount(offer.total)}</span>
            ) : null}
          </p>
          <Button
            className="relative min-w-0 flex-1 overflow-hidden !h-[46px] whitespace-nowrap tracking-[.04em]"
            disabled={!offer.ready}
            aria-describedby={statusId}
            onClick={() => void offer.addSelected()}
          >
            <BusyLabel busy={offer.adding} status={t("offers.adding")}>
              <span className="min-w-0 truncate">{t("offers.addAll")}</span>
            </BusyLabel>
          </Button>
        </div>
      ) : null}
    </Wrap>
  );
}

/**
 * An offer piece's price in Sapil's money format: this shopper's price by the one rule (D56), with
 * what it was struck, or the API's own price text when the amount or currency is not known.
 */
function OfferPiecePrice({ product, currency }: { product: OfferShopProduct; currency: string | null }) {
  const t = useSapilCopy();
  const money = useSapilMoney();
  const price = useOfferProductPrice(product, currency);
  if ("text" in price) return price.text ? <span dir="ltr">{price.text}</span> : null;
  return (
    <span dir="ltr" data-offer-piece-price>
      {price.pending ? <PendingPrice text={money(price.now, price.currency)} /> : money(price.now, price.currency)}
      {price.was != null && !price.pending ? (
        <s className="text-sapil-muted font-[400] text-[.875em] ms-[6px]">
          <span className="sr-only">{t("product.was")} </span>
          {money(price.was, price.currency)}
        </s>
      ) : null}
    </span>
  );
}
