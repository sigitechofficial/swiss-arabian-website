import type { GiftCatalogHit } from "../hooks/useGiftCatalog";
import type { PromotionGiftLine } from "../types/promotions";
import { firstCurrencyCode, formatMoney } from "@/lib/format/money";
import { englishTranslator, type Translator } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  cline,
  clineBody,
  clineMedia,
  clineMeta,
  clinePrice,
  clineRow,
  drawerLineName,
  drawerLinePrice,
  drawerLineTag,
  drawerLineTop,
  giftDrawerBody,
  giftDrawerLine,
  giftDrawerMedia,
  giftDrawerMeta,
} from "@/styles/cartChrome";
import {
  coline,
  colineBody,
  colineMedia,
  colineName,
  colinePrice,
  colineTop,
} from "@/styles/checkoutChrome";

function isSourceSku(value: string): boolean {
  return value.includes(":") || value.length > 48;
}

export function giftCardTitle(
  line: PromotionGiftLine,
  product: GiftCatalogHit | null | undefined,
  t: Translator = englishTranslator,
): string {
  if (product?.title) return product.title;
  const name = line.name?.trim();
  if (name && !isSourceSku(name)) return name;
  return t("checkout.confirmation.freeGift");
}

export function giftCardSku(
  line: PromotionGiftLine,
  product: GiftCatalogHit | null | undefined,
): string | null {
  const catalogSku = product?.sku?.trim();
  if (catalogSku && !isSourceSku(catalogSku)) return catalogSku;
  if (!isSourceSku(line.sku)) return line.sku;
  return null;
}

/** Display-only gift. Catalog price is struck through; the customer pays nothing. */
export function GiftCartItem({
  line,
  product,
  currency,
  variant = "checkout",
}: {
  line: PromotionGiftLine;
  product?: GiftCatalogHit | null;
  /** The bag's currency, for a gift whose catalog entry names none; null when not known. */
  currency: string | null;
  /** Checkout summary uses the bag-drawer row; cart page uses full `cline`; the bag drawer a compact row. */
  variant?: "checkout" | "cart" | "drawer";
}) {
  const t = useShopCopy();
  const title = giftCardTitle(line, product, t);
  const imageUrl = product?.imageUrl || line.imageUrl;
  const money = firstCurrencyCode(product?.currency, currency);
  // The struck-out catalog value needs its currency; without one it is left out.
  const list =
    money && product?.price != null && product.price > 0
      ? product.price * line.quantity
      : null;

  if (variant === "drawer") {
    return (
      <article className={giftDrawerLine} aria-label={t("promotions.gift.lineLabel", { name: title })}>
        <div className={giftDrawerMedia}>
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="" />
          ) : null}
        </div>
        <div className={giftDrawerBody}>
          <div className={drawerLineTop}>
            <p className={drawerLineName}>{title}</p>
            <GiftPrice
              list={list}
              currency={money}
              className={drawerLinePrice}
            />
          </div>
          <div className={giftDrawerMeta}>
            <span className={drawerLineTag}>{t("checkout.confirmation.freeGift")}</span>
            <span>{t("checkout.confirmation.qty", { qty: line.quantity })}</span>
          </div>
        </div>
      </article>
    );
  }

  if (variant === "checkout") {
    return (
      <article className={coline} aria-label={t("promotions.gift.lineLabel", { name: title })}>
        <div className={colineMedia}>
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt=""
              onError={(e) => {
                e.currentTarget.style.visibility = "hidden";
              }}
            />
          ) : null}
          <b>{line.quantity}</b>
        </div>
        <div className={colineBody}>
          <div className={colineTop}>
            <h3 className={colineName}>{title}</h3>
            <GiftPrice list={list} currency={money} className={colinePrice} />
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={cline} aria-label={t("promotions.gift.lineLabel", { name: title })}>
      <div className={clineMedia}>
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt={title} />
        ) : null}
      </div>
      <div className={clineBody}>
        <div className={clineRow}>
          <h3>{title}</h3>
          <GiftPrice list={list} currency={money} className={clinePrice} />
        </div>
        <p className={clineMeta}>{t("checkout.confirmation.qty", { qty: line.quantity })}</p>
      </div>
    </article>
  );
}

function GiftPrice({
  list,
  currency,
  className,
}: {
  list: number | null;
  currency: string | null;
  className: string;
}) {
  const t = useShopCopy();
  return (
    <p className={`${className} flex flex-col items-end gap-1`} dir="ltr">
      {list != null ? (
        <span className="text-[0.72rem] font-medium leading-none text-[rgb(33_33_33/0.45)] line-through">
          {formatMoney(list, currency)}
        </span>
      ) : null}
      <span>{t("orders.free")}</span>
    </p>
  );
}
