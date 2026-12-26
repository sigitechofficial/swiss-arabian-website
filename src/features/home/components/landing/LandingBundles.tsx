"use client";

import { revealOnScroll } from "@/lib/motion/revealOnScroll";
import { contentOr } from "@/lib/i18n/ContentLanguage";
import { titleWords } from "@/lib/i18n/wordCase";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { stripHtml } from "@/features/catalog/utils/stripHtml";
import { useLayoutEffect, useState } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import type { ProductSummary } from "@/features/catalog/types/product";
import { chromeNavLinks, useNavigation } from "@/features/navigation";
import { useMarket } from "@/providers/MarketProvider";
import { useHomeCollectionProducts } from "../../hooks/useHomeCollectionProducts";
import { ShopperPrice } from "@/features/catalog/components/ShopperPrice";
import { giftSetsHref } from "../../utils/giftSetsHref";
import { pillSolid, visuallyHidden } from "@/styles/siteChrome";
import { SizedImage } from "@/components/ui/SizedImage";
import { optimizedImageUrl } from "@/lib/images/optimizedImageUrl";

/** Shop-this-bundle switches from a corner card to a fixed bottom sheet. */
const MOBILE_SHEET_BREAKPOINT = "(max-width: 1023px)";

/**
 * Phones: the photo's own shape (535 × 690, so 129vw tall) up to 68% of the screen. The height is
 * set, not an aspect ratio with a max height: that shrank the banner's width with it, leaving half
 * the row empty (Azure dev, 2026-12-24); the photo covers the full width and crops instead.
 * Until the photo arrives (it loads when the shopper nears it), the brand's dark ink (close to the photo) stands
 * behind the white words and the glass card: the old beige left them unreadable for a second or two.
 */
const bundleSection =
  "group/campaign relative grid min-h-[clamp(440px,46vw,620px)] place-items-center overflow-hidden max-[1023px]:block max-[1023px]:min-h-0 max-[1023px]:data-[open=true]:[&_[data-campaign-actions]]:pointer-events-none max-[1023px]:data-[open=true]:[&_[data-campaign-actions]]:invisible max-[767px]:h-[min(129vw,68vh,620px)] max-[767px]:w-full min-[768px]:max-[1023px]:aspect-[16/10] bg-ink min-[1024px]:place-items-end";

const bundlePicture = "absolute inset-0 m-0 block size-full";

const bundleMedia =
  "absolute inset-0 size-full object-cover max-[1023px]:object-center min-[1024px]:origin-center min-[1024px]:scale-[1.02] min-[1024px]:object-[center_38%]";

const bundleScrim =
  "pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(10,8,5,0.22)_0%,rgba(10,8,5,0.08)_32%,rgba(10,8,5,0.16)_58%,rgba(10,8,5,0.5)_100%)] max-[1023px]:bg-[linear-gradient(to_bottom,rgba(10,8,5,0.22)_0%,rgba(10,8,5,0.08)_32%,rgba(10,8,5,0.18)_58%,rgba(0,0,0,0.52)_100%)]";

const bundleContent =
  "relative z-[1] w-full text-white max-[1023px]:absolute max-[1023px]:inset-x-0 max-[1023px]:bottom-0 max-[1023px]:max-w-none max-[1023px]:px-[var(--chrome-edge,1rem)] max-[1023px]:py-4 max-[1023px]:text-start min-[768px]:max-[1023px]:ps-[11.7%] min-[768px]:max-[1023px]:pe-[var(--chrome-edge,1rem)] min-[1024px]:mx-auto min-[1024px]:max-w-[var(--chrome-content-max,1200px)] min-[1024px]:px-[var(--chrome-edge,1rem)] min-[1024px]:pb-[clamp(1.5rem,3vw,2.5rem)]";

const bundleActions =
  "mt-0 flex flex-row flex-wrap items-center justify-start gap-3 max-[767px]:flex-col max-[767px]:items-stretch min-[768px]:max-[1023px]:gap-6";

const bundlePill =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border px-[1.4rem] py-[0.7rem] font-[family-name:var(--font-sans)] text-caption! font-semibold! tracking-[0.08em] text-white! capitalize no-underline shadow-[0_2px_12px_rgba(20,10,6,0.22)] transition-[background,border-color,color] duration-300 max-[767px]:w-full min-[1024px]:h-11 min-[1024px]:shadow-none";

const bundlePillSolid =
  `${bundlePill} border-copper bg-copper hover:border-copper-deep hover:bg-copper-deep hover:text-white! min-[1024px]:border-transparent min-[1024px]:bg-white min-[1024px]:text-[var(--ink,#241f1b)]! min-[1024px]:hover:border-transparent min-[1024px]:hover:bg-white min-[1024px]:hover:text-[var(--ink,#241f1b)]!`;

const bundlePillGhost =
  `${bundlePill} border-copper bg-copper hover:border-copper-deep hover:bg-copper-deep hover:text-white! min-[1024px]:border-white min-[1024px]:bg-transparent min-[1024px]:hover:border-white min-[1024px]:hover:bg-white min-[1024px]:hover:text-[var(--ink,#241f1b)]!`;

const shopPanel =
  "absolute end-[clamp(1rem,3vw,2.5rem)] bottom-[clamp(1.25rem,3vw,2.5rem)] z-[2] w-[min(360px,calc(100%-2rem))] overflow-hidden rounded-[8px] border border-white/28 bg-[linear-gradient(165deg,rgba(255,255,255,0.16)_0%,rgba(255,255,255,0.08)_100%)] shadow-[0_30px_60px_-12px_rgba(10,6,3,0.5),0_2px_8px_rgba(10,6,3,0.18),inset_0_1px_0_rgba(255,255,255,0.35),inset_0_-1px_0_rgba(0,0,0,0.12)] backdrop-blur-[32px] backdrop-saturate-[1.8] max-[1023px]:fixed max-[1023px]:inset-x-0 max-[1023px]:top-auto max-[1023px]:bottom-0 max-[1023px]:z-[120] max-[1023px]:w-auto max-[1023px]:max-h-[min(78vh,520px)] max-[1023px]:overflow-y-auto max-[1023px]:rounded-t-[14px] max-[1023px]:rounded-b-none max-[1023px]:border-white/65 max-[1023px]:border-b-0 max-[1023px]:bg-[linear-gradient(165deg,rgba(255,255,255,0.88)_0%,rgba(250,246,238,0.92)_100%)] max-[1023px]:shadow-[0_-16px_48px_rgba(10,6,3,0.35),inset_0_1px_0_rgba(255,255,255,0.9)] max-[1023px]:backdrop-blur-[40px] max-[1023px]:backdrop-saturate-[1.6]";

const shopHead =
  "flex items-center justify-between gap-3 border-b border-white/14 px-[1.85rem] pt-[1.15rem] pb-[0.9rem] max-[1023px]:border-[rgba(36,31,27,0.12)]";

const shopTitle =
  "text-caption font-bold tracking-[0.14em] text-white/92 capitalize max-[1023px]:text-[var(--ink,#241f1b)]";

const shopClose =
  "inline-flex size-[30px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/16 bg-white/8 text-white/75 transition-[background,color] duration-300 hover:bg-white/20 hover:text-white max-[1023px]:border-[rgba(36,31,27,0.12)] max-[1023px]:bg-[rgba(36,31,27,0.06)] max-[1023px]:text-[rgba(36,31,27,0.7)] max-[1023px]:hover:bg-[rgba(36,31,27,0.12)] max-[1023px]:hover:text-[var(--ink,#241f1b)] [&_svg]:size-[15px]";

const shopList =
  "m-0 w-full list-none px-[1.85rem] py-[0.15rem] [&>li+li]:border-t [&>li+li]:border-white/12 max-[1023px]:[&>li+li]:border-[rgba(36,31,27,0.1)]";

const shopItem =
  "group/item flex items-center gap-3 py-[0.85rem] text-white/94 no-underline max-[1023px]:text-[var(--ink,#241f1b)]";

const shopThumb =
  "h-[60px] w-[50px] shrink-0 rounded-[8px] border border-white/16 bg-white/14 object-contain p-1 max-[1023px]:border-[rgba(36,31,27,0.1)] max-[1023px]:bg-white/90";

// Name: up to 2 lines, description: 1 line; longer text ends with "…" (full text in the tooltip).
const shopName =
  "line-clamp-2 break-words text-body-sm leading-[1.3] font-semibold text-white/96 transition-colors duration-300 group-hover/item:text-[var(--beige,#e8d8bb)] max-[1023px]:text-[var(--ink,#241f1b)] max-[1023px]:group-hover/item:text-copper";

const shopConc =
  "mt-[0.2rem] block truncate text-caption tracking-[0.09em] text-white/60 capitalize max-[1023px]:text-[rgba(36,31,27,0.55)]";

// Under the name (C41): beside it, the price left the name 119 px on laptops and tablets.
// On the dark glass card (desktop), the struck price and the percentage get light colours: their
// own colours are for a light background (the phone sheet keeps them) and were barely readable.
const shopPrice =
  "mt-[0.3rem] block text-body-sm font-semibold text-[var(--beige,#e8d8bb)] max-[1023px]:text-copper min-[1024px]:[&_s]:text-white/65 min-[1024px]:[&_s~span]:text-[var(--copper-light)]";

const shopCta = `${pillSolid} mx-[1.85rem] mt-4 mb-[1.4rem] box-border flex w-[calc(100%-3.7rem)]`;

const shopRestore =
  "absolute end-[clamp(1rem,3vw,2.5rem)] bottom-[clamp(1.25rem,3vw,2.5rem)] z-[2] inline-flex size-12 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-white/14 text-white shadow-[0_12px_30px_rgba(10,6,3,0.35)] backdrop-blur-xl backdrop-saturate-[1.6] transition-[background] duration-300 hover:bg-white/24 max-[1023px]:top-[var(--chrome-edge,1rem)] max-[1023px]:end-[var(--chrome-edge,1rem)] max-[1023px]:bottom-auto max-[1023px]:z-10 max-[1023px]:size-[52px] max-[1023px]:border-copper max-[1023px]:bg-copper max-[1023px]:shadow-[0_10px_28px_rgba(10,6,3,0.45)] max-[1023px]:hover:border-copper-deep max-[1023px]:hover:bg-copper-deep [&_svg]:size-[19px]";

/**
 * The small line under a product name ("100 ml"); none when the product has none. Products
 * picked in the admin carry their whole short description here, which filled
 * the card: only short text is shown.
 */
function shortLabel(subtitle: string | null | undefined): string | null {
  const text = stripHtml(subtitle ?? "").replace(/\s+/g, " ").trim();
  return text && text.length <= 40 ? text : null;
}

export type LandingBundlesProps = {
  eyebrow?: string | null;
  heading?: string | null;
  description?: string | null;
  desktopImage?: string | null;
  mobileImage?: string | null;
  primaryCtaLabel?: string | null;
  primaryCtaHref?: string | null;
  secondaryCtaLabel?: string | null;
  secondaryCtaHref?: string | null;
  panelEnabled?: boolean;
  panelTitle?: string | null;
  panelCtaLabel?: string | null;
  panelCtaHref?: string | null;
  products?: ProductSummary[];
};

export function LandingBundles({
  eyebrow: eyebrowProp,
  heading: headingProp,
  description: descriptionProp,
  desktopImage = "/assets/bundles-hero.jpg",
  mobileImage = "/assets/bundle-mobile-hero.webp",
  primaryCtaLabel,
  primaryCtaHref = "/collections/bundles",
  secondaryCtaLabel,
  secondaryCtaHref,
  panelEnabled = true,
  panelTitle,
  panelCtaLabel,
  panelCtaHref = "/collections/bundles",
  products: productsProp,
}: LandingBundlesProps = {}) {
  const t = useShopCopy();
  // Not set by the CMS (undefined): the house wording in the page's language.
  const eyebrow = eyebrowProp === undefined ? t("landing.bundles.eyebrow") : eyebrowProp;
  const heading = headingProp === undefined ? t("landing.bundles.heading") : headingProp;
  const description = descriptionProp === undefined ? t("landing.bundles.description") : descriptionProp;
  // Start closed so SSR / first paint never flash a fixed bottom sheet
  // over the hero. Desktop flips open in useLayoutEffect.
  const [open, setOpen] = useState(false);
  const { marketId } = useMarket();
  const { chromeItems } = useNavigation(marketId || undefined);
  // Not set by the CMS (undefined): the market's own gift sets collection.
  const menuLinks = [
    ...chromeNavLinks(chromeItems),
    ...chromeItems.flatMap((item) =>
      item.type === "mega" ? item.groups.flatMap((group) => group.links) : [],
    ),
  ];
  const secondaryHref =
    secondaryCtaHref === undefined ? giftSetsHref(menuLinks) : secondaryCtaHref;
  // Real products of the market's bundles collection (none: the list is empty).
  const fetched = useHomeCollectionProducts("bundles", 2);
  const fromCms = productsProp !== undefined;
  const bundleItems = fromCms ? productsProp.slice(0, 8) : fetched.products.slice(0, 2);

  useLayoutEffect(() => {
    const mq = window.matchMedia(MOBILE_SHEET_BREAKPOINT);
    const sync = () => {
      // Mobile/tablet: always start (and stay default) closed — the sheet
      // is fixed over the hero. Desktop: open as a corner card.
      // Re-run on breakpoint change so resizing from desktop → mobile
      // does not leave the sheet stuck open.
      setOpen(!mq.matches);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  // The phone's picture, at the phone's width (UAE-G1173).
  const phoneImage = mobileImage || desktopImage || null;

  return (
    <section
      ref={revealOnScroll}
      className={bundleSection}
      id="campaign"
      data-open={open ? "true" : "false"}
      aria-labelledby="campaign-heading"
    >
      <picture className={bundlePicture}>
        <source
          media="(max-width: 767px)"
          srcSet={phoneImage ? optimizedImageUrl(phoneImage, 768) : undefined}
        />
        <SizedImage
          className={bundleMedia}
          src={desktopImage || "/assets/bundles-hero.jpg"}
          alt={heading || t("landing.bundles.alt")}
          width={2048}
          sizes="100vw"
          height={1152}
          loading="lazy"
          decoding="async"
        />
      </picture>
      <div className={bundleScrim} aria-hidden="true" />
      <div className={bundleContent} data-reveal>
        <p className={visuallyHidden}>{contentOr(eyebrow, null)}</p>
        <p className={visuallyHidden} id="campaign-heading">
          {contentOr(heading, null)}
        </p>
        <p className={visuallyHidden}>{contentOr(description, null)}</p>
        <div className={bundleActions} data-campaign-actions>
          {primaryCtaHref ? (
            <LocaleLink className={bundlePillSolid} href={primaryCtaHref}>
              {contentOr(primaryCtaLabel, t("landing.bundles.primary"))}
            </LocaleLink>
          ) : null}
          {secondaryHref ? (
            <LocaleLink className={bundlePillGhost} href={secondaryHref}>
              {contentOr(secondaryCtaLabel, t("landing.bundles.secondary"))}
            </LocaleLink>
          ) : null}
        </div>
      </div>

      {panelEnabled ? (
      <aside
        className={shopPanel}
        aria-label={panelTitle || t("landing.bundles.panelTitle")}
        hidden={!open}
      >
        <div className={shopHead}>
          <span className={shopTitle}>{contentOr(panelTitle, t("landing.bundles.panelTitle"))}</span>
          <button
            className={shopClose}
            type="button"
            onClick={() => setOpen(false)}
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
            <span className={visuallyHidden}>{t("landing.bundles.dismiss")}</span>
          </button>
        </div>
        <ul className={shopList} role="list">
          {bundleItems.map((product, index) => (
            <li key={product.id}>
              <LocaleLink
                className={shopItem}
                href={`/products/${product.slug}`}
              >
                <SizedImage
                  className={shopThumb}
                  src={product.imageUrl ?? `/assets/collection-${index + 1}.jpg`}
                  alt=""
                  width={60}
                />
                <span className="min-w-0 flex-1">
                  <span className={shopName} title={titleWords(product.title)}>{titleWords(product.title)}</span>
                  {shortLabel(product.subtitle) ? (
                    <span className={shopConc} title={shortLabel(product.subtitle) ?? undefined}>{shortLabel(product.subtitle)}</span>
                  ) : null}
                  <span className={shopPrice}>
                    {/* This shopper's price (list, markdown, automatic discount: the one rule, D56). */}
                    <ShopperPrice product={product} unavailable={t("cart.unavailable.UNAVAILABLE")} />
                  </span>
                </span>
              </LocaleLink>
            </li>
          ))}
        </ul>
        <LocaleLink className={shopCta} href={panelCtaHref || "/collections/bundles"}>
          {contentOr(panelCtaLabel, t("landing.bundles.panelCta"))}
        </LocaleLink>
      </aside>
      ) : null}

      {panelEnabled ? (
      <button
        className={shopRestore}
        type="button"
        hidden={open}
        onClick={() => setOpen(true)}
      >
        <svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          aria-hidden="true"
        >
          <path d="M10 4.5a1.4 1.4 0 1 1 1 2.4L10 8l7 5H3l7-5" />
        </svg>
        <span className={visuallyHidden}>{t("landing.bundles.show")}</span>
      </button>
      ) : null}
    </section>
  );
}
