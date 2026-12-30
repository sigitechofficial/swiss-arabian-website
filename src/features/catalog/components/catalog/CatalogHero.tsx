"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import dynamic from "next/dynamic";
import { useLayoutEffect, useState, type ReactNode } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { pageContainer } from "@/styles/siteChrome";
import {
  collectionEm,
  collectionEyebrow,
  collectionHead,
  collectionBanner,
  collectionBannerImage,
  collectionHero,
  collectionHeroSolo,
  collectionHeroMedia,
  collectionHeroWideBare,
  collectionHeroPanelBare,
  collectionHeroPanel,
  collectionIntro,
  collectionTitle,
  crumbs,
  crumbsList,
} from "@/styles/shopChrome";
import { getImageProps } from "next/image";
import { MediaImage } from "@/components/ui/MediaImage";
import { isOptimizableImageSrc } from "@/lib/images/remoteImagePatterns";
import type { CatalogBannerSlide } from "../../api/catalog.service";
import { BannerSlideshow } from "./BannerSlideshow";
import {
  catalogAction,
  catalogActionOnLight,
  catalogActionPhone,
  catalogBannerPhone,
  catalogBannerSlidePhone,
  catalogEmOnLight,
  catalogEyebrowOnLight,
  catalogIntroOnLight,
  catalogBannerSlideshowPhone,
  catalogEmPhone,
  catalogEyebrowPhone,
  catalogHeadPhone,
  catalogHeroMediaPhone,
  catalogHeroPanelPhone,
  catalogHeroPhone,
  catalogIntroClamped,
  catalogIntroPhone,
  catalogIntroToggle,
  catalogIntroToggleClosed,
  catalogIntroToggleOpen,
  catalogTitlePhone,
  catalogAbout,
  catalogAboutInner,
} from "../../catalogChrome";

// The HTML cleaner is heavy: only a collection whose text is HTML loads it (the server still renders it).
const CatalogIntroHtml = dynamic(() => import("./CatalogIntroHtml"));

const HTML_TAG = /<\/?[a-z][a-z0-9]*\b[^>]*>/i;

type CatalogHeroMeta = {
  eyebrow: string;
  title: string;
  titleEm: string;
  intro: string;
  heroImage: string;
  /** Small-screen banner version (store banners). */
  heroImageMobile?: string;
  /** Banner pixel sizes: the space is reserved before the image loads (no layout shift). */
  heroSize?: {
    width: number | null;
    height: number | null;
    mobileWidth: number | null;
    mobileHeight: number | null;
  } | null;
  /** Wide banner artwork: full width above the title, never cropped. */
  wide?: boolean;
  /** Banner slides with phone / tablet / desktop art (admin "Banners"); 2+ = slideshow. */
  heroSlides?: CatalogBannerSlide[];
  /** A link under the description (an offer list: back to every fragrance). */
  action?: { href: string; label: string } | null;
};

/** The banner spans the page container (max 1200px). */
const BANNER_SIZES = "(max-width: 1200px) 100vw, 1200px";

/**
 * Resized `srcSet` for a banner when the optimiser can serve it and its pixel
 * size is known (needed for the aspect ratio). Otherwise the original file.
 */
function bannerSource(src: string, width: number | null | undefined, height: number | null | undefined) {
  if (!width || !height || !isOptimizableImageSrc(src)) {
    return { src, srcSet: undefined, sizes: undefined };
  }
  const { props } = getImageProps({ src, alt: "", width, height, sizes: BANNER_SIZES });
  return { src: props.src, srcSet: props.srcSet, sizes: props.sizes };
}

/**
 * Wide store banner, the page's LCP image. Art-directed: on phones the store's own phone banner,
 * in its own shape, as on the live store (QA-36, the owner: "get the mobile image back"). The wide
 * banner squeezed to ~98px at 375 made its printed words unreadable. UAE-G834 had dropped the
 * portrait phone art to show products in the first screen; the owner chose the store's art.
 */
function CollectionBanner({ meta, alt }: { meta: CatalogHeroMeta; alt: string }) {
  const size = meta.heroSize;
  const desktop = bannerSource(meta.heroImage, size?.width, size?.height);
  const mobile =
    meta.heroImageMobile?.trim()
      ? bannerSource(meta.heroImageMobile, size?.mobileWidth, size?.mobileHeight)
      : null;
  return (
    <picture className={`${collectionBanner} ${catalogBannerPhone}`}>
      {mobile ? (
        <source
          media="(max-width: 767px)"
          srcSet={mobile.srcSet ?? mobile.src}
          sizes={mobile.sizes}
          width={size?.mobileWidth ?? undefined}
          height={size?.mobileHeight ?? undefined}
        />
      ) : null}
      <img
        className={collectionBannerImage}
        src={desktop.src}
        srcSet={desktop.srcSet}
        sizes={desktop.sizes}
        alt={alt}
        width={size?.width ?? undefined}
        height={size?.height ?? undefined}
        fetchPriority="high"
        loading="eager"
      />
    </picture>
  );
}

/**
 * The collection's description under its title. On phones a long one shows its first two lines
 * and a "Read more" button at the end of the last one (UAE C87); the whole text stays in the page for search engines and
 * screen readers. Wider screens always show all of it.
 */
function CollectionIntro({
  intro,
  onLight,
  clamped = true,
}: {
  intro: string;
  onLight: boolean;
  /** Two lines and "Read more" on phones; at the end of the page the whole text shows. */
  clamped?: boolean;
}) {
  const copy = useShopCopy();
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  useLayoutEffect(() => {
    if (!element || open || !clamped) return;
    const measure = () => setLong(element.scrollHeight > element.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, intro, open, clamped]);
  const className = `${onLight ? catalogIntroOnLight : collectionIntro} ${catalogIntroPhone} ${open || !clamped ? "" : catalogIntroClamped}`;
  return (
    <div className="relative">
      {HTML_TAG.test(intro) ? (
        // Collection descriptions from Shopify are HTML ("<p>…</p>"): show them formatted, cleaned first.
        <CatalogIntroHtml intro={intro} className={className} introRef={setElement} />
      ) : (
        <div ref={setElement} id="collection-intro" className={className}>
          <p className="m-0">{intro}</p>
        </div>
      )}
      {long || open ? (
        <button
          type="button"
          className={`${catalogIntroToggle} ${open ? catalogIntroToggleOpen : catalogIntroToggleClosed}`}
          aria-expanded={open}
          aria-controls="collection-intro"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? copy("catalog.intro.less") : copy("catalog.intro.more")}
        </button>
      ) : null}
    </div>
  );
}

/** How the hero lays out: a wide banner over the page, or a title panel (with a photo beside it). */
function heroLayout(meta: CatalogHeroMeta) {
  // Art taller than it is wide is no banner: at full width it filled two desktop screens before the
  // first product (450 x 650 drawn 1,730px tall). It stands beside the title instead.
  const portrait =
    !((meta.heroSlides?.length ?? 0) > 1) &&
    Boolean(meta.heroSize?.width && meta.heroSize.height && meta.heroSize.height > meta.heroSize.width);
  const wide = Boolean(meta.wide && !portrait);
  // Under a wide banner the title panel is the page's light background, not the dark block.
  const onLight = Boolean(wide && (meta.heroImage || meta.heroSlides?.length));
  return { wide, onLight };
}

/**
 * The collection's description at the end of the page, above the footer (the owner, Azure dev
 * 2026-12-30: the products come straight under the banner and title). The title stays at the top.
 */
export function CatalogAbout({ meta, children }: { meta: CatalogHeroMeta; children?: ReactNode }) {
  if (!meta.intro && !children) return null;
  return (
    <section className={catalogAbout} aria-labelledby="collection-heading">
      {meta.intro ? (
        <div className={`${pageContainer} ${catalogAboutInner}`}>
          <CollectionIntro intro={meta.intro} onLight clamped={false} />
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function CatalogHero({
  meta,
  heroAlt,
  introAtEnd = false,
}: {
  meta: CatalogHeroMeta;
  heroAlt: string;
  /** The description is drawn at the end of the page (CatalogAbout), not under the title. */
  introAtEnd?: boolean;
}) {
  const copy = useShopCopy();
  const { wide, onLight } = heroLayout(meta);
  // The photo beside the title. Without one the title panel takes the whole width: a two-column
  // box with an empty white half read as a missing banner (Azure dev, offer lists 2026-12-23).
  const sideImage = Boolean(meta.heroImage && !wide);
  return (
    <section className={`${collectionHead} ${catalogHeadPhone}`} aria-labelledby="collection-heading">
      <div className={pageContainer}>
        <nav className={crumbs} aria-label={copy("nav.breadcrumb")}>
          <ol className={crumbsList} role="list">
            <li>
              <LocaleLink href="/">{copy("home")}</LocaleLink>
            </li>
            <li aria-current="page">
              {titleWords([meta.title, meta.titleEm].filter(Boolean).join(" "))}
            </li>
          </ol>
        </nav>

        {wide && meta.heroSlides?.length ? (
          <BannerSlideshow
            slides={meta.heroSlides}
            // A slide without its own description is described by the collection's name (not
            // by another slide's description).
            fallbackAlt={[meta.title, meta.titleEm].filter(Boolean).join(" ") || heroAlt}
            sizes={BANNER_SIZES}
            className={catalogBannerSlideshowPhone}
            pictureClassName={`${collectionBanner} ${catalogBannerSlidePhone}`}
            imgClassName={collectionBannerImage}
          />
        ) : wide && meta.heroImage ? (
          <CollectionBanner meta={meta} alt={heroAlt} />
        ) : null}

        <div className={`${onLight ? collectionHeroWideBare : sideImage ? collectionHero : collectionHeroSolo} ${catalogHeroPhone}`}>
          {sideImage ? (
            <MediaImage
              className={`${collectionHeroMedia} ${catalogHeroMediaPhone}`}
              src={meta.heroImage}
              alt={heroAlt}
              width={720}
              height={1040}
              sizes="(max-width: 860px) 100vw, 500px"
              fetchPriority="high"
              loading="eager"
            />
          ) : null}
          <div className={`${onLight ? collectionHeroPanelBare : collectionHeroPanel} ${catalogHeroPanelPhone} ${sideImage ? "max-[767px]:pt-2!" : ""}`}>
            {meta.eyebrow ? <p className={`${onLight ? catalogEyebrowOnLight : collectionEyebrow} ${catalogEyebrowPhone}`}>{meta.eyebrow}</p> : null}
            <h1 className={`${collectionTitle} ${catalogTitlePhone}`} id="collection-heading">
              {titleWords(meta.title)}
              {meta.titleEm ? <em className={`${onLight ? catalogEmOnLight : collectionEm} ${catalogEmPhone}`}> {titleWords(meta.titleEm)}</em> : null}
            </h1>
            {meta.intro && !introAtEnd ? <CollectionIntro intro={meta.intro} onLight={onLight} /> : null}
            {meta.action ? (
              <LocaleLink className={`${onLight ? catalogActionOnLight : catalogAction} ${catalogActionPhone}`} href={meta.action.href}>
                {meta.action.label}
              </LocaleLink>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
