"use client";

import { buttonClass } from "../../ui/Button";
import { cx } from "../../ui/shared";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SapilLink } from "../commerce/shared";
import type { SapilBagGiftData } from "./SapilBagDrawerView";
import { SizedImage } from "@/components/ui/SizedImage";

/**
 * A free gift as a line of the surface it sits in (owner, 2026-12-11: "why is the free gift block
 * shown differently at all three places"): the same parts in the drawer, on the bag page and in the
 * checkout summary: picture, name, the "Free gift" pill with the quantity, and "Free" over the
 * gift's struck catalogue value. `size` matches the surface's own line row (bag lines 72px,
 * checkout summary lines 68px).
 */
export function SapilGiftRow({ gift, size = "bag" }: { gift: SapilBagGiftData; size?: "bag" | "summary" }) {
  const t = useSapilCopy();
  if (gift.kind === "notice") {
    return (
      <p className="py-[12px] text-[13px] text-sapil-ink-2 border-b border-sapil-line" role="status">
        {gift.message}
      </p>
    );
  }
  if (gift.kind === "choose") {
    return (
      // Wraps instead of squeezing: on a narrow summary the button drops under the line, its text on one
      // line (2026-12-20, Sapil checkout at 375: "Choose your free gift" broke out of the 36px button).
      <div className="flex flex-wrap items-center justify-between gap-[12px] my-[12px] py-[12px] px-[14px] rounded-[14px] bg-sapil-p-mint">
        <b className="min-w-0 text-[14px] font-[600]">{t("bag.giftWaiting")}</b>
        <button type="button" onClick={gift.onChoose} className={cx(buttonClass("add"), "!h-[36px] shrink-0 whitespace-nowrap")}>
          {t("bag.giftChoose")}
        </button>
      </div>
    );
  }
  return (
    <div>
      {gift.gifts.map((item) => (
        <div
          key={item.key}
          aria-label={t("bag.giftItem", { name: item.name })}
          role="group"
          className={cx(
            "grid gap-[14px] border-b border-sapil-line items-center",
            size === "bag" ? "grid-cols-[72px_minmax(0,1fr)_auto] py-[16px]" : "grid-cols-[68px_minmax(0,1fr)_auto] py-[12px]",
          )}
        >
          <span className={cx("aspect-square bg-sapil-p-mint grid place-items-center", size === "bag" ? "rounded-sapil-sm" : "rounded-[14px]")}>
            {item.imageSrc ? (
              <SizedImage width={80} src={item.imageSrc} alt="" className="h-[84%] object-contain" />
            ) : null}
          </span>
          <span className="min-w-0">
            <b
              className={cx(
                "block leading-[1.2] [overflow-wrap:anywhere]",
                size === "bag" ? "font-sapil-serif font-[400] text-[18px]" : "font-[600] text-[15px] leading-[1.3]",
              )}
            >
              {/* The gift's own product page, like any bag line (tester 2026-12-12). */}
              {item.href ? (
                <SapilLink href={item.href} className="hover:underline underline-offset-[3px]">
                  {item.name}
                </SapilLink>
              ) : (
                item.name
              )}
            </b>
            <small className="text-[13px] text-sapil-muted">
              <span className="me-[6px] py-[1px] px-[8px] rounded-full bg-sapil-ok-soft text-sapil-ok font-[600]">{t("bag.giftTag")}</span>
              {t("bag.giftQty", { count: item.quantity })}
            </small>
          </span>
          <span className="text-end font-[600] tabular-nums">
            {t("bag.giftFree")}
            {item.listPrice ? (
              <s className="block text-[13px] font-[400] text-sapil-muted">
                <span className="sr-only">{t("bag.was")} </span>
                {item.listPrice}
              </s>
            ) : null}
          </span>
        </div>
      ))}
      {gift.onChange ? (
        <button type="button" onClick={gift.onChange} className={cx(buttonClass("link"), "mt-[10px] !text-[13px]")}>
          {t("bag.giftChange")}
        </button>
      ) : null}
    </div>
  );
}
