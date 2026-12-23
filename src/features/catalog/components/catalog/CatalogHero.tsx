"use client";

import { useLayoutEffect, useRef, useState } from "react";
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
import { sanitizeCatalogHtml } from "@/features/catalog/utils/catalogHtml";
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
  catalogTitlePhone,
} from "../../catalogChrome";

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
 * The collection's description under its title. On phones a long one shows its first four lines
 * and a "Read more" button (UAE C87); the whole text stays in the page for search engines and
 * screen readers. Wider screens always show all of it.
 */
function CollectionIntro({ intro, onLight }: { intro: string; onLight: boolean }) {
  const copy = useShopCopy();
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || open) return;
    const measure = () => setLong(element.scrollHeight > element.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [intro, open]);
  const className = `${onLight ? catalogIntroOnLight : collectionIntro} ${catalogIntroPhone} ${open ? "" : catalogIntroClamped}`;
  return (
    <>
      {HTML_TAG.test(intro) ? (
        // Collection descriptions from Shopify are HTML ("<p>…</p>"): show them formatted, cleaned first.
        <div
          ref={ref}
          id="collection-intro"
          className={`${className} [&_p]:m-0 [&_p+p]:mt-3 [&_ul]:list-disc [&_ul]:ps-5`}
          dangerouslySetInnerHTML={{ __html: sanitizeCatalogHtml(intro) }}
        />
      ) : (
        <div ref={ref} id="collection-intro" className={className}>
          <p className="m-0">{intro}</p>
        </div>
      )}
      {long || open ? (
        <button
          type="button"
          className={catalogIntroToggle}
          aria-expanded={open}
          aria-controls="collection-intro"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? copy("catalog.intro.less") : copy("catalog.intro.more")}
        </button>
      ) : null}
    </>
  );
}

export function CatalogHero({ meta, heroAlt }: { meta: CatalogHeroMeta; heroAlt: string }) {
  const copy = useShopCopy();
  // Under a wide banner the title panel is the page's light background, not the dark block.
  const onLight = Boolean(meta.wide && (meta.heroImage || meta.heroSlides?.length));
  // The photo beside the title. Without one the title panel takes the whole width: a two-column
  // box with an empty white half read as a missing banner (Azure dev, offer lists 2026-12-23).
  const sideImage = Boolean(meta.heroImage && !meta.wide);
  return (
    <section className={`${collectionHead} ${catalogHeadPhone}`} aria-labelledby="collection-heading">
      <div className={pageContainer}>
        <nav className={crumbs} aria-label={copy("nav.breadcrumb")}>
          <ol className={crumbsList} role="list">
            <li>
              <LocaleLink href="/">{copy("home")}</LocaleLink>
            </li>
            <li aria-current="page">
              {[meta.title, meta.titleEm].filter(Boolean).join(" ")}
            </li>
          </ol>
        </nav>

        {meta.wide && meta.heroSlides?.length ? (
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
        ) : meta.wide && meta.heroImage ? (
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
          <div className={`${onLight ? collectionHeroPanelBare : collectionHeroPanel} ${catalogHeroPanelPhone}`}>
            {meta.eyebrow ? <p className={`${onLight ? catalogEyebrowOnLight : collectionEyebrow} ${catalogEyebrowPhone}`}>{meta.eyebrow}</p> : null}
            <h1 className={`${collectionTitle} ${catalogTitlePhone}`} id="collection-heading">
              {meta.title}
              {meta.titleEm ? <em className={`${onLight ? catalogEmOnLight : collectionEm} ${catalogEmPhone}`}> {meta.titleEm}</em> : null}
            </h1>
            {meta.intro ? <CollectionIntro intro={meta.intro} onLight={onLight} /> : null}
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
