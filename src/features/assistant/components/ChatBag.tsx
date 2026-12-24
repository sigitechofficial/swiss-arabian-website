"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { Minus, Plus } from "lucide-react";
import type { AccentClass } from "./accentClass";
import { useBag } from "@/features/cart/hooks/useBag";
import { showsDistinctSize } from "@/features/cart/utils/showsDistinctSize";
import { atLineLimit, lineLimitNote } from "@/features/cart/utils/lineLimit";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import { BundleLinePill } from "@/features/promotions/components/BundleLinePill";
import { GiftWithPurchase } from "@/features/promotions/components/GiftWithPurchase";
import { LineOfferTags } from "@/features/promotions/components/LineOfferTags";
import { PromoLinePrice } from "@/features/promotions/components/PromoLinePrice";
import { formatMoney } from "@/lib/format/money";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useAssistantCopy } from "@/features/assistant/assistantCopy";
import {
  cartQtyLimit,
  drawerLine,
  drawerLineActions,
  drawerLineBody,
  drawerLineImg,
  drawerLineMeta,
  drawerLineName,
  drawerLinePrice,
  drawerLineQty,
  drawerLineRemove,
  drawerLineTop,
} from "@/styles/cartChrome";
import { SizedImage } from "@/components/ui/SizedImage";

/**
 * The shopper's bag inside the chat, line for line as the bag shows it (user, 2026-12-15): the
 * bag drawer's compact line built from the bag's own pieces — the price before offers struck and
 * the price after (PromoLinePrice), offer tags, the bundle pill, "Unavailable", the size rule, the
 * quantity limit and the free gift — as the order pages do since D199. The shop's own `useBag`
 * acts on the real bag, so a change here is a change to the bag.
 */
export function ChatBag({ accent }: { accent: AccentClass }) {
  const copy = useAssistantCopy();
  const t = useShopCopy();
  const { orderedLines, completedBundlePill, promotions, setLineQuantity, removeLine, amountDue, currency, checkoutBlocked, syncing } =
    useBag();

  if (orderedLines.length === 0) {
    return (
      <div data-assistant-bag className="rounded-xl border border-black/10 bg-white p-3 text-xs">
        <p className="m-0">{copy("assistant.bag.empty")}</p>
      </div>
    );
  }

  return (
    <div data-assistant-bag className="overflow-hidden rounded-xl border border-black/10 bg-white text-xs">
      {/* The drawer's line in a narrower card (about 300px on a phone): less inset and a 60px photo,
          so the name, prices and bundle pill keep their room. The free gift too (it sits a level deeper). */}
      <div className="[&_article]:grid-cols-[60px_minmax(0,1fr)] [&_article]:gap-3 [&_article]:px-3 [&_article]:py-3 [&>article:last-child]:border-b-0 [&>div:last-child_article:last-child]:border-b-0 [&_article>div:first-child]:size-[60px]">
        {orderedLines.map((line) => {
          const image = resolveCatalogImageUrl(line.imageUrl ?? null);
          const href = line.slug ? `/products/${line.slug}` : null;
          const limit = lineLimitNote(line, t);
          return (
            <article key={line.cartItemId ?? line.variantId} className={drawerLine} data-assistant-bag-line>
              <div className={drawerLineImg}>
                {image ? (
                  <SizedImage width={76} src={image} alt="" />
                ) : null}
              </div>
              <div className={drawerLineBody}>
                <div className={drawerLineTop}>
                  <p className={drawerLineName}>
                    {href ? (
                      <LocaleLink href={href} className="text-inherit no-underline hover:text-copper">
                        {titleWords(line.title)}
                      </LocaleLink>
                    ) : (
                      line.title
                    )}
                  </p>
                  {line.isSellable === false ? (
                    <p className={drawerLinePrice}>{t("cart.unavailable.UNAVAILABLE")}</p>
                  ) : (
                    <PromoLinePrice className={drawerLinePrice} snapshot={promotions} line={line} />
                  )}
                </div>
                {showsDistinctSize(line.title, line.sizeLabel) ? (
                  <p className={drawerLineMeta}>
                    <bdi>{line.sizeLabel}</bdi>
                  </p>
                ) : null}
                <LineOfferTags snapshot={promotions} line={line} currency={currency} className="col-span-2 mt-1" />
                <BundleLinePill pill={completedBundlePill(line)} className="col-span-2 mt-1" />
                <div className={drawerLineActions}>
                  <div className={drawerLineQty}>
                    <button
                      type="button"
                      onClick={() => setLineQuantity(line, Math.max(1, line.quantity - 1))}
                      aria-label={t("cart.line.decreaseNamed", { name: line.title })}
                      disabled={line.isSellable === false || line.quantity <= 1}
                    >
                      <Minus size={13} />
                    </button>
                    <span dir="ltr" aria-live="polite">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setLineQuantity(line, line.quantity + 1)}
                      aria-label={t("cart.line.increaseNamed", { name: line.title })}
                      disabled={line.isSellable === false || atLineLimit(line)}
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                  <button
                    type="button"
                    className={drawerLineRemove}
                    onClick={() => removeLine(line)}
                    aria-label={t("cart.line.removeNamed", { name: line.title })}
                  >
                    {t("account.remove")}
                  </button>
                </div>
                {limit ? (
                  <p className={cartQtyLimit} role="status">
                    {limit}
                  </p>
                ) : null}
              </div>
            </article>
          );
        })}
        <GiftWithPurchase currency={currency} surface="drawer" />
      </div>
      <div className="space-y-2 border-t border-black/10 p-3">
        {amountDue != null ? (
          <p className="m-0 flex justify-between font-medium">
            <span>{copy("assistant.bag.total")}</span>
            <span dir="ltr">{formatMoney(amountDue, currency)}</span>
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <LocaleLink
            href="/cart"
            className="rounded-full border border-black/15 bg-white px-3.5 py-1.5 font-medium text-brand-ink no-underline hover:border-black/40"
          >
            {copy("assistant.viewBag")}
          </LocaleLink>
          {checkoutBlocked || syncing ? null : (
            <LocaleLink href="/checkout" className={`rounded-full px-3.5 py-1.5 font-medium text-white no-underline ${accent}`}>
              {copy("assistant.checkout")}
            </LocaleLink>
          )}
        </div>
      </div>
    </div>
  );
}
