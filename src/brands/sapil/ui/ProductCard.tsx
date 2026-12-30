import type { ElementType, ReactNode } from "react";
import {
  cx,
  DefaultLink,
  CheckIcon,
  PlusIcon,
  tintStyle,
  type SapilLinkComponent,
  type SapilTint,
} from "./shared";
import { Price } from "./Typography";
import { SizedImage } from "@/components/ui/SizedImage";

export type ProductCardProps = {
  name: string;
  href: string;
  /**
   * image URL (rendered as <img>), or an element such as next/image filling its box. An empty URL
   * (a product without a picture) shows the tile in its colour, never `<img src="">`.
   */
  image: string | ReactNode;
  /** the picture's own description; default none (the image link is named by `viewLabel`) */
  imageAlt?: string;
  /** media tile colour (v9 tint() → one of the pastels) */
  tile?: SapilTint;
  /** formatted price, e.g. "AED 63" */
  price: ReactNode;
  /** struck-out full price, e.g. "AED 90" */
  was?: ReactNode;
  /** screen-reader word before the was-price (default "was") */
  wasLabel?: string;
  /** whole-number discount for the "−30%" badge (`.card-off`) */
  discountPercent?: number;
  /** two pill tags, e.g. ["EDP", "Unisex"] */
  tags?: ReactNode[];
  /** blue tags (note-search hits, `.card-tags.hit`) */
  tagsHighlighted?: boolean;
  /** scent family line, e.g. "Fruity · Strawberry · Pineapple" (`.card-fam`) */
  family?: ReactNode;
  /** v9 hides the family line; set true to show it (see README: needs a decision) */
  showFamily?: boolean;
  /** image zoom: bottles 1.62, gift boxes 1 (`.card.gift`), body sprays 1.15 (`.card.deo`) */
  shape?: "bottle" | "gift" | "deo";
  /** adds the round + button (shown at ≤749px, as v9) */
  onAdd?: () => void;
  /** accessible name of the + button ("Add {name} to bag"), in the page's language; pass it with `onAdd` */
  addLabel?: string;
  /** "added" state of the + button (stays Sapil blue; the pill shows `addedText`) */
  added?: boolean;
  /** "Shop Now" pill that rises on hover, in the page's language */
  quickLabel: string;
  /** In place of that pill: the card's own control in the same pill (Add to bag, then − n +), `QUICK_PILL` */
  quick?: ReactNode;
  /** accessible name of the image link ("View {name}"), in the page's language */
  viewLabel: string;
  /** visible word on the phone add button ("Add"): a filled pill instead of the round + */
  addText?: ReactNode;
  /** word shown on that pill while `added` ("Added") */
  addedText?: ReactNode;
  /** The bag already holds the most one order can have ("Max 9 in bag"): the pill is off and says so. */
  fullText?: ReactNode;
  /** a status pill in the badge spot (e.g. "Out of stock"); wins over the −% badge */
  badge?: ReactNode;
  /** small round controls at the tile's top end corner (wishlist, quick view) */
  actions?: ReactNode;
  /** under the price (e.g. "Notify me" when out of stock) */
  footer?: ReactNode;
  /** Under the name: the bottle's facts ("EDP · Women · 100ML") and its stars. */
  meta?: ReactNode;
  /** the product's offer as a filled pill beside the price (QA-103) */
  offer?: ReactNode;
  headingLevel?: ElementType;
  LinkComponent?: SapilLinkComponent;
  className?: string;
};

/**
 * Image zoom per shape; pages that pass their own image element apply it themselves. None: every
 * product photo shows as supplied, contained in its box, at every size (owner 2026-12-30: images "too
 * enlarged on some places"; v9 zoomed bottles 1.62).
 */
export const PRODUCT_CARD_ZOOM = {
  bottle: "",
  gift: "",
  deo: "",
} as const;

/**
 * The pill that rises over the bottom of the tile on hover (v9 "Shop Now"), drawn white and filled black
 * from below. Also shown while a control inside it has the keyboard focus.
 */
export const QUICK_PILL =
  "absolute start-[18px] end-[18px] bottom-[16px] z-[4] min-h-[48px] inline-flex items-center justify-center isolate overflow-hidden bg-sapil-white text-sapil-accent border border-sapil-white rounded-[80px] text-[14px] font-[500] opacity-0 [transform:translateY(18px)] [transition:color_.35s,transform_.35s,opacity_.35s] group-hover:opacity-100 group-hover:[transform:none] group-hover:text-sapil-white focus-within:opacity-100 focus-within:[transform:none] focus-within:text-sapil-white before:content-[''] before:absolute before:inset-[-24%] before:bg-sapil-accent before:[transform:translateY(118%)_rotate(-4deg)] before:[transition:transform_.6s_cubic-bezier(.22,.61,.36,1)] before:z-[-1] group-hover:before:[transform:translateY(0)_rotate(-4deg)] focus-within:before:[transform:translateY(0)_rotate(-4deg)] max-749:hidden";

/** v9 `.card`: tinted 1:1.5 media tile, −% badge, hover "Shop Now", tags, name, price. */
export function ProductCard({
  name,
  href,
  image,
  imageAlt,
  tile,
  price,
  was,
  wasLabel,
  discountPercent,
  tags,
  tagsHighlighted,
  family,
  showFamily = false,
  shape = "bottle",
  onAdd,
  added,
  quickLabel,
  quick,
  viewLabel,
  addLabel,
  addText,
  addedText,
  fullText,
  badge,
  actions,
  footer,
  meta,
  offer,
  // Product names are not headings (SEO audit p10, p12); a page may still ask for one.
  headingLevel: H = "p",
  LinkComponent = DefaultLink,
  className,
}: ProductCardProps) {
  return (
    <article className={cx("group relative flex flex-col font-[400]", className)}>
      <div
        style={tintStyle("--sapil-tile", tile)}
        // clip, not hidden: the zoomed image overflows, and a hidden-overflow box can be scrolled
        // (focusing the add button scrolled the bottle out of place). A clip box never scrolls.
        // Tall where the screen allows; on a short screen no taller than keeps the whole card in view
        // (--sapil-card-img-max, theme.css): the picture is contained, so the bottle is never cut.
        className="relative aspect-[1/1.5] max-h-[var(--sapil-card-img-max)] rounded-[18px] bg-sapil-tile overflow-clip w-full max-749:rounded-[16px]"
      >
        {badge || discountPercent ? (
          <span className="absolute top-[12px] start-[12px] z-[3] bg-sapil-white text-sapil-sale rounded-full py-[5px] px-[10px] text-[12px] font-[500] pointer-events-none">
            {badge ?? `−${discountPercent}%`}
          </span>
        ) : null}
        <LinkComponent
          href={href}
          aria-label={viewLabel}
          className="absolute inset-0 w-full h-full block [&>img]:w-full [&>img]:h-full [&>img]:object-contain"
        >
          {typeof image === "string" ? (
            image.trim() ? (
              <SizedImage width={480} sizes="(max-width: 767px) 50vw, (max-width: 1279px) 33vw, 25vw" src={image} alt={imageAlt ?? ""} loading="lazy" className={PRODUCT_CARD_ZOOM[shape]} />
            ) : (
              // D76: no picture, the tile alone (as the shop card): an empty src made React warn and the
              // browser could fetch the page again; the link keeps its name from `viewLabel`.
              <span aria-hidden="true" data-no-image="" />
            )
          ) : (
            image
          )}
        </LinkComponent>
        {actions ? (
          <div className="absolute top-[12px] end-[12px] z-[5] flex flex-col gap-[8px]">{actions}</div>
        ) : null}
        {quick ?? (
          <LinkComponent href={href} tabIndex={-1} aria-hidden="true" className={QUICK_PILL}>
            {quickLabel}
          </LinkComponent>
        )}
        {onAdd && (
          <button
            type="button"
            onClick={onAdd}
            disabled={Boolean(fullText)}
            aria-label={addLabel}
            className={
              addText
                ? cx(
                    "absolute end-[12px] bottom-[12px] z-[4] h-[36px] min-w-[64px] px-[16px] rounded-full hidden max-749:inline-flex items-center justify-center text-[13px] font-[500] text-sapil-white shadow-[0_6px_14px_-8px_rgba(20,40,80,.55)] [transition:background_.2s,transform_.18s] active:[transform:scale(.95)]",
                    fullText
                      ? "cursor-not-allowed border border-sapil-line-2 !bg-sapil-white !text-sapil-ink-2 !shadow-none active:[transform:none]"
                      : "border border-sapil-accent bg-sapil-accent hover:bg-sapil-white hover:text-sapil-accent",
                  )
                : cx(
                    "absolute end-[12px] bottom-[12px] z-[4] w-[40px] h-[40px] rounded-full hidden max-749:grid place-items-center [transition:background_.2s,color_.2s,transform_.18s] [&_svg]:w-[18px] [&_svg]:h-[18px] active:[transform:scale(.95)] disabled:opacity-40 disabled:cursor-not-allowed",
                    "bg-sapil-accent text-sapil-white border border-sapil-accent hover:bg-sapil-white hover:text-sapil-accent",
                  )
            }
          >
            {fullText && addText ? fullText : addText ? (added && addedText ? addedText : addText) : added ? <CheckIcon /> : <PlusIcon />}
          </button>
        )}
      </div>
      <div className="pt-[14px]">
        {tags && tags.length > 0 && (
          <div className="flex gap-[8px] flex-wrap mb-[10px]">
            {tags.map((t, i) => (
              <span
                key={i}
                className={cx(
                  "py-[6px] px-[13px] rounded-full text-[11px] leading-[1] uppercase",
                  tagsHighlighted ? "bg-sapil-accent text-sapil-white" : "text-sapil-ink",
                )}
              >
                {t}
              </span>
            ))}
          </div>
        )}
        {/* The name at 18px (16px on phones), was 16/14px: too small under the card (owner 2026-12-18). */}
        <H className="sapil-h m-0 mb-[6px] font-sapil-sans font-[500] text-[16px] leading-[1] text-sapil-ink max-749:text-[15px]">
          <LinkComponent href={href} className="leading-[1.3] hover:text-sapil-accent">
            {name}
          </LinkComponent>
        </H>
        {meta}
        {showFamily && family && (
          <p className="text-[11px] tracking-[.12em] uppercase text-sapil-muted mt-[2px] mb-[6px]">{family}</p>
        )}
        {offer ? (
          <div className="flex flex-wrap items-center gap-x-[8px] gap-y-[4px]">
            <Price variant="card" value={price} was={was} wasLabel={wasLabel} />
            {offer}
          </div>
        ) : (
          <Price variant="card" value={price} was={was} wasLabel={wasLabel} />
        )}
        {footer}
      </div>
    </article>
  );
}
