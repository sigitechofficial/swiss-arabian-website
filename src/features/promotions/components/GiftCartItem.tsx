import { titleWords } from "@/lib/i18n/wordCase";
import type { GiftCatalogHit } from "../hooks/useGiftCatalog";
import type { PromotionGiftLine } from "../types/promotions";
import { firstCurrencyCode, formatMoney } from "@/lib/format/money";
import { englishTranslator, type Translator } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import {
  cartRow,
  cartRowBody,
  cartRowMedia,
  cartRowName,
  cartRowPrice,
  cartRowTop,
  drawerLine,
  drawerLineBody,
  drawerLineImg,
  drawerLineName,
  drawerLinePrice,
  drawerLineTag,
  drawerLineTop,
} from "@/styles/cartChrome";
import {
  coline,
  colineBody,
  colineMedia,
  colineName,
  colinePrice,
  colineTop,
} from "@/styles/checkoutChrome";
import { SizedImage } from "@/components/ui/SizedImage";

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
  onChange = null,
  changeHref = null,
}: {
  line: PromotionGiftLine;
  product?: GiftCatalogHit | null;
  /** The bag's currency, for a gift whose catalog entry names none; null when not known. */
  currency: string | null;
  /** Checkout summary uses the bag-drawer row; cart page uses full `cline`; the bag drawer a compact row. */
  variant?: "checkout" | "cart" | "drawer";
  /** Opens the gift choices; null when the shopper has no choice. */
  onChange?: (() => void) | null;
  /** Checkout: where the gift is changed (the bag, with its choices open); null when there is no choice. */
  changeHref?: string | null;
}) {
  const t = useShopCopy();
  const title = titleWords(giftCardTitle(line, product, t));
  // The gift's own product page, like any bag line (tester 2026-12-12); plain text when it has none.
  const name = product?.slug ? (
    <LocaleLink href={`/products/${product.slug}`} className="hover:underline underline-offset-2">
      {title}
    </LocaleLink>
  ) : (
    title
  );
  const imageUrl = product?.imageUrl || line.imageUrl;
  const money = firstCurrencyCode(product?.currency, currency);
  // The struck-out catalog value needs its currency; without one it is left out.
  const list =
    money && product?.price != null && product.price > 0
      ? product.price * line.quantity
      : null;

  // QA-127 (owner: "why is the free gift block shown differently at all three places"): the gift is a
  // bag line like the others on each surface (that surface's own row), with the same parts everywhere:
  // the struck value and "Free", the "Free gift" pill and the quantity.
  const meta = (
    <p className="m-0 flex items-center gap-2 text-caption text-[rgb(33_33_33/0.55)]">
      <span className={drawerLineTag}>{t("checkout.confirmation.freeGift")}</span>
      <span>{t("checkout.confirmation.qty", { qty: line.quantity })}</span>
    </p>
  );
  // In the gift's own row, where the other lines have "Remove" (owner, 2026-12-17). One wrapping row: in
  // a narrow bag (the chat's) the link goes under the quantity, never over it.
  const changeClass =
    "relative ms-auto cursor-pointer border-0 bg-transparent p-0 text-caption whitespace-nowrap text-[rgb(33_33_33/0.55)] underline after:absolute after:inset-x-0 after:-inset-y-2.5 after:content-[''] hover:text-[var(--ink)]";
  const details = (
    <div className="col-span-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
      {meta}
      {onChange ? (
        <button type="button" className={changeClass} onClick={onChange}>
          {t("promotions.gift.change")}
        </button>
      ) : changeHref ? (
        <LocaleLink href={changeHref} className={changeClass}>
          {t("promotions.gift.change")}
        </LocaleLink>
      ) : null}
    </div>
  );
  const image = imageUrl ? (
    <SizedImage
      width={120}
      src={imageUrl}
      alt=""
      onError={(e) => {
        e.currentTarget.style.visibility = "hidden";
      }}
    />
  ) : null;

  if (variant === "drawer") {
    return (
      <article className={drawerLine} aria-label={t("promotions.gift.lineLabel", { name: title })}>
        <div className={drawerLineImg}>{image}</div>
        <div className={drawerLineBody}>
          <div className={drawerLineTop}>
            <p className={drawerLineName}>{name}</p>
            <GiftPrice list={list} currency={money} className={drawerLinePrice} />
          </div>
          {details}
        </div>
      </article>
    );
  }

  if (variant === "checkout") {
    return (
      <article className={coline} aria-label={t("promotions.gift.lineLabel", { name: title })}>
        <div className={colineMedia}>{image}</div>
        <div className={colineBody}>
          <div className={colineTop}>
            <h3 className={colineName}>{name}</h3>
            <GiftPrice list={list} currency={money} className={colinePrice} />
          </div>
          {details}
        </div>
      </article>
    );
  }

  return (
    <article className={cartRow} aria-label={t("promotions.gift.lineLabel", { name: title })}>
      <div className={cartRowMedia}>{image}</div>
      <div className={cartRowBody}>
        <div className={cartRowTop}>
          <h3 className={cartRowName}>{name}</h3>
          <GiftPrice list={list} currency={money} className={cartRowPrice} />
        </div>
        {details}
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
        <span className="text-caption font-medium leading-none text-[rgb(33_33_33/0.45)] line-through">
          {formatMoney(list, currency)}
        </span>
      ) : null}
      <span>{t("orders.free")}</span>
    </p>
  );
}
