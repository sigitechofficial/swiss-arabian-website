"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { pageContainer } from "@/styles/siteChrome";
import {
  hero,
  heroBtnGhost,
  heroBtnSolid,
  heroCta,
  heroEyebrow,
  heroGlow,
  heroImg,
  heroInner,
  heroLead,
  heroMedia,
  heroTitle,
} from "@/styles/landingChrome";
import type { HeroSlide } from "../../constants/heroSlides";
import { HeroSwiper } from "./HeroSwiper";
import { getImageProps } from "next/image";
import { useState } from "react";
import { isOptimizableImageSrc } from "@/lib/images/remoteImagePatterns";

export type LandingHeroCta = {
  href: string;
  label: string;
};

function HeroCtaLink({ href, className, children }: { href: string; className: string; children: string }) {
  if (href.startsWith("#")) {
    return (
      <a
        className={className}
        href={href}
        onClick={(event) => {
          const node = document.getElementById(href.slice(1));
          if (!node) return;
          event.preventDefault();
          node.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      >
        {children}
      </a>
    );
  }
  return (
    <LocaleLink className={className} href={href}>
      {children}
    </LocaleLink>
  );
}

/** The hero spans the full viewport width. */
const HERO_SIZES = "100vw";

/** Full-width responsive candidates for `src` via the optimiser, or the original file. */
function heroSource(src: string): { src: string; srcSet?: string } {
  if (!isOptimizableImageSrc(src)) return { src };
  const { props } = getImageProps({ src, alt: "", fill: true, sizes: HERO_SIZES });
  return { src: props.src, srcSet: props.srcSet };
}

/**
 * CMS hero media, the page's LCP image. Art-directed: the mobile image is a
 * different file, not a resize. Both are resized to the screen by the optimiser.
 */
function HeroPicture({ desktop, mobile, alt }: { desktop: string; mobile: string; alt: string }) {
  const large = heroSource(desktop);
  const small = heroSource(mobile);
  return (
    <picture>
      <source media="(max-width: 700px)" srcSet={small.srcSet ?? small.src} sizes={HERO_SIZES} />
      <img
        className={heroImg}
        src={large.src}
        srcSet={large.srcSet}
        sizes={HERO_SIZES}
        alt={alt}
        loading="eager"
        fetchPriority="high"
      />
    </picture>
  );
}

export type LandingHeroProps = {
  eyebrow?: string;
  title?: string;
  lead?: string;
  /** When set, renders a static responsive image instead of the default swiper. */
  desktopImage?: string | null;
  mobileImage?: string | null;
  /** Multi-slide media; ignored when desktopImage is set. */
  slides?: HeroSlide[];
  autoplay?: boolean;
  autoplayIntervalMs?: number;
  showNavigation?: boolean;
  primaryCta?: LandingHeroCta | null;
  secondaryCta?: LandingHeroCta | null;
};

export function LandingHero({
  eyebrow: eyebrowProp,
  title: titleProp,
  lead: leadProp,
  desktopImage,
  mobileImage,
  slides,
  autoplay,
  autoplayIntervalMs,
  showNavigation,
  primaryCta: primaryProp,
  secondaryCta: secondaryProp,
}: LandingHeroProps = {}) {
  const t = useShopCopy();
  // Not set by the CMS (undefined): the house wording in the page's language.
  const eyebrow = eyebrowProp === undefined ? t("landing.hero.eyebrow") : eyebrowProp;
  const title = titleProp === undefined ? t("landing.hero.title") : titleProp;
  const lead = leadProp === undefined ? t("landing.hero.lead") : leadProp;
  const primaryCta =
    primaryProp === undefined ? { href: "/products", label: t("landing.hero.primary") } : primaryProp;
  const secondaryCta =
    secondaryProp === undefined ? { href: "#story", label: t("landing.hero.secondary") } : secondaryProp;
  const cmsDesktop = desktopImage?.trim();
  const cmsMobile = mobileImage?.trim() || cmsDesktop;
  const useCmsMedia = Boolean(cmsDesktop);
  const useCmsSlides = !useCmsMedia && Boolean(slides?.length);
  const [slideIndex, setSlideIndex] = useState(0);
  // A slide with its own title or lead (a discount's slide) speaks for itself while it is on
  // screen: its own words and button, not the section's.
  const activeSlide = useCmsSlides ? slides?.[slideIndex] : undefined;
  const ownWords = Boolean(activeSlide?.title || activeSlide?.lead);
  const shownEyebrow = ownWords ? activeSlide?.eyebrow : eyebrow;
  const shownTitle = ownWords ? activeSlide?.title : title;
  const shownLead = ownWords ? activeSlide?.lead : lead;
  const shownPrimary = ownWords ? activeSlide?.cta ?? null : primaryCta;
  const shownSecondary = ownWords ? null : secondaryCta;

  return (
    <section className={hero} aria-labelledby="heroTitle">
      <div className={heroMedia}>
        {useCmsMedia && cmsDesktop ? (
          <HeroPicture desktop={cmsDesktop} mobile={cmsMobile ?? cmsDesktop} alt={title || ""} />
        ) : (
          <HeroSwiper
            slides={useCmsSlides ? slides : undefined}
            autoplay={autoplay}
            autoplayIntervalMs={autoplayIntervalMs}
            showNavigation={showNavigation}
            onSlideChange={setSlideIndex}
          />
        )}
        <div className={heroGlow} />
      </div>
      <div className={`${pageContainer} ${heroInner}`}>
        {shownEyebrow ? <p className={heroEyebrow}>{shownEyebrow}</p> : null}
        <p className={heroTitle} id="heroTitle">
          {shownTitle}
        </p>
        {shownLead ? <p className={heroLead}>{shownLead}</p> : null}
        {shownPrimary || shownSecondary ? (
          <div className={heroCta}>
            {shownPrimary ? (
              <HeroCtaLink className={heroBtnSolid} href={shownPrimary.href}>
                {shownPrimary.label}
              </HeroCtaLink>
            ) : null}
            {shownSecondary ? (
              <HeroCtaLink className={heroBtnGhost} href={shownSecondary.href}>
                {shownSecondary.label}
              </HeroCtaLink>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
