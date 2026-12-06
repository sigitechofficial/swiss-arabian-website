"use client";

import type { AccentClass } from "./accentClass";
import { useBag } from "@/features/cart/hooks/useBag";
import { showsDistinctSize } from "@/features/cart/utils/showsDistinctSize";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import { formatMoney } from "@/lib/format/money";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useAssistantCopy } from "@/features/assistant/assistantCopy";
import { displayProductName } from "./productName";

/**
 * The shopper's bag inside the chat: the same lines, quantities and amount as the bag drawer, with
 * the same actions (the shop's own `useBag`), so a change here is a change to the real bag.
 */
export function ChatBag({ accent }: { accent: AccentClass }) {
  const copy = useAssistantCopy();
  const { orderedLines, setLineQuantity, removeLine, amountDue, currency, checkoutBlocked, syncing } = useBag();

  if (orderedLines.length === 0) {
    return (
      <div data-assistant-bag className="rounded-xl border border-black/10 bg-white p-3 text-xs">
        <p className="m-0">{copy("assistant.bag.empty")}</p>
      </div>
    );
  }

  return (
    <div data-assistant-bag className="space-y-2 rounded-xl border border-black/10 bg-white p-3 text-xs">
      <ul className="m-0 list-none space-y-2 p-0">
        {orderedLines.map((line) => {
          const image = resolveCatalogImageUrl(line.imageUrl ?? null);
          return (
            <li key={line.variantId} className="flex items-start gap-2">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt="" className="size-10 shrink-0 rounded-md bg-black/5 object-contain" />
              ) : null}
              <div className="min-w-0 flex-1">
                <p dir="auto" className="m-0 line-clamp-2 font-medium leading-snug">
                  {displayProductName(line.title)}
                </p>
                <p className="m-0 opacity-70">
                  {/* The bag drawer's rule: no size that is a placeholder or repeats the product name. */}
                  {showsDistinctSize(line.title, line.sizeLabel) ? (
                    <>
                      <bdi>{line.sizeLabel}</bdi>
                      {" · "}
                    </>
                  ) : null}
                  {formatMoney(line.unitPrice * line.quantity, line.currency || currency)}
                </p>
              </div>
              {/* Quantity on top, Remove under it: the name keeps the row's width. */}
              <div className="flex shrink-0 flex-col items-end gap-1">
                <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={copy("assistant.bag.less", { name: line.title })}
                  disabled={line.quantity <= 1}
                  onClick={() => setLineQuantity(line, line.quantity - 1)}
                  className="flex size-6 cursor-pointer items-center justify-center rounded-full border border-black/15 disabled:opacity-40"
                >
                  −
                </button>
                <span className="w-5 text-center" aria-live="polite">
                  {line.quantity}
                </span>
                <button
                  type="button"
                  aria-label={copy("assistant.bag.more", { name: line.title })}
                  disabled={line.maxQuantity != null && line.quantity >= line.maxQuantity}
                  onClick={() => setLineQuantity(line, line.quantity + 1)}
                  className="flex size-6 cursor-pointer items-center justify-center rounded-full border border-black/15 disabled:opacity-40"
                >
                  +
                </button>
                </div>
                <button
                  type="button"
                  aria-label={copy("assistant.bag.remove", { name: line.title })}
                  onClick={() => removeLine(line)}
                  className="cursor-pointer rounded-md px-1 py-0.5 underline underline-offset-2 opacity-70 hover:opacity-100"
                >
                  {copy("assistant.bag.removeShort")}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {amountDue != null ? (
        <p className="m-0 flex justify-between border-t border-black/10 pt-2 font-medium">
          <span>{copy("assistant.bag.total")}</span>
          <span>{formatMoney(amountDue, currency)}</span>
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2 pt-1">
        <LocaleLink href="/cart" className="rounded-full border border-black/15 bg-white px-3.5 py-1.5 font-medium text-sa-primary no-underline hover:border-black/40">
          {copy("assistant.viewBag")}
        </LocaleLink>
        {checkoutBlocked || syncing ? null : (
          <LocaleLink href="/checkout" className={`rounded-full px-3.5 py-1.5 font-medium text-white no-underline ${accent}`}>
            {copy("assistant.checkout")}
          </LocaleLink>
        )}
      </div>
    </div>
  );
}
