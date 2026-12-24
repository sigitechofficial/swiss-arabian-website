"use client";

import { ContentText } from "@/lib/i18n/ContentLanguage";
import { titleWords } from "@/lib/i18n/wordCase";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { pageContainer } from "@/styles/siteChrome";
import {
  hero,
  heroArtShaped,
  heroArtShapedWide,
  heroBtnGhost,
  heroBtnSolid,
  heroCta,
  heroEyebrow,
  heroGlow,
  heroInner,
  heroLead,
  heroMedia,
  heroMediaPlain,
  heroTitle,
  heroWords,
} from "@/styles/landingChrome";
import type { HeroSlide } from "../../constants/heroSlides";
import { HeroSwiper } from "./HeroSwiper";
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { HeroPicture } from "./HeroPicture";

/** An artwork's pixel size (CMS media library). */
export type HeroArtSize = { width: number; height: number };

function ratio(size: HeroArtSize | null | undefined): string | null {
  return size && size.width > 0 && size.height > 0
    ? `${size.width} / ${size.height}`
    : null;
}

export type LandingHeroCta = {
  href: string;
  label: string;
};

function HeroCtaLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: ReactNode;
}) {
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
  /** h2 on the home page (a section); h1 where the hero is the page's own title (UAE-G941). */
  headingLevel?: "h1" | "h2";
  /**
   * The banners' artwork size (desktop, and the phone art when there is one). With no words of the
   * hero's own, the box takes this shape so the banner's printed words are never cropped (QA-33).
   */
  artSize?: {
    desktop?: HeroArtSize | null;
    mobile?: HeroArtSize | null;
  } | null;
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
  headingLevel = "h2",
  artSize,
}: LandingHeroProps = {}) {
  // One id per section instance: a page may show the same section twice (UAE-G880).
  const titleId = useId();
  const Heading = headingLevel;
  const t = useShopCopy();
  // Not set by the CMS (undefined): the house wording in the page's language.
  const eyebrow =
    eyebrowProp === undefined ? t("landing.hero.eyebrow") : eyebrowProp;
  const title = titleProp === undefined ? t("landing.hero.title") : titleProp;
  const lead = leadProp === undefined ? t("landing.hero.lead") : leadProp;
  const primaryCta =
    primaryProp === undefined
      ? { href: "/products", label: t("landing.hero.primary") }
      : primaryProp;
  const secondaryCta =
    secondaryProp === undefined
      ? { href: "#story", label: t("landing.hero.secondary") }
      : secondaryProp;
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
  const shownPrimary = ownWords ? (activeSlide?.cta ?? null) : primaryCta;
  const shownSecondary = ownWords ? null : secondaryCta;
  // Words the CMS wrote (a slide's own, or a value it set): their own language in a fallback block (B18-1).
  const cms = {
    eyebrow: ownWords || eyebrowProp !== undefined,
    title: ownWords || titleProp !== undefined,
    lead: ownWords || leadProp !== undefined,
    primary: ownWords || primaryProp !== undefined,
    secondary: secondaryProp !== undefined,
  };
  const mark = (fromCms: boolean, text: ReactNode) =>
    fromCms ? <ContentText>{typeof text === "string" ? titleWords(text) : text}</ContentText> : text;
  // Dimmed only under live words: a banner that prints its own words stays as designed (UAE-G826).
  const liveWords = Boolean(
    shownEyebrow || shownTitle || shownLead || shownPrimary || shownSecondary,
  );

  // The hero's own words (not a slide's): with none, the banners speak for themselves and are
  // shown whole, in their artwork's shape; otherwise the usual photo hero behind the words.
  const sectionWords = Boolean(
    eyebrow || title || lead || primaryCta || secondaryCta,
  );
  const wideRatio = sectionWords ? null : ratio(artSize?.desktop);
  const phoneRatio = wideRatio ? ratio(artSize?.mobile) : null;
  const shape: CSSProperties | undefined = wideRatio
    ? ({
        "--hero-art-wide": wideRatio,
        ...(phoneRatio ? { "--hero-art-phone": phoneRatio } : {}),
      } as CSSProperties)
    : undefined;
  const sectionClass = !shape
    ? hero
    : phoneRatio
      ? heroArtShaped
      : heroArtShapedWide;

  return (
    <section className={sectionClass} style={shape} aria-labelledby={titleId}>
      <div className={liveWords ? heroMedia : heroMediaPlain}>
        {useCmsMedia && cmsDesktop ? (
          <HeroPicture
            desktop={cmsDesktop}
            mobile={cmsMobile ?? cmsDesktop}
            alt={title || ""}
          />
        ) : (
          <HeroSwiper
            slides={useCmsSlides ? slides : undefined}
            autoplay={autoplay}
            autoplayIntervalMs={autoplayIntervalMs}
            showNavigation={showNavigation}
            onSlideChange={setSlideIndex}
          />
        )}
        {liveWords ? <div className={heroGlow} /> : null}
      </div>
      <div className={`${pageContainer} ${heroInner}`}>
        <div className={heroWords}>
          {shownEyebrow ? (
            <p className={heroEyebrow}>{mark(cms.eyebrow, shownEyebrow)}</p>
          ) : null}
          {shownTitle ? (
            <Heading className={heroTitle} id={titleId}>
              {mark(cms.title, shownTitle)}
            </Heading>
          ) : (
            // No words on a banner that carries its own: the section is still named for screen readers.
            <Heading className="sr-only" id={titleId}>
              {activeSlide?.alt ? (
                <ContentText>{activeSlide.alt}</ContentText>
              ) : (
                t("landing.hero.title")
              )}
            </Heading>
          )}
          {shownLead ? (
            <p className={heroLead}>{mark(cms.lead, shownLead)}</p>
          ) : null}
          {shownPrimary || shownSecondary ? (
            <div className={heroCta}>
              {shownPrimary ? (
                <HeroCtaLink className={heroBtnSolid} href={shownPrimary.href}>
                  {mark(cms.primary, shownPrimary.label)}
                </HeroCtaLink>
              ) : null}
              {shownSecondary ? (
                <HeroCtaLink
                  className={heroBtnGhost}
                  href={shownSecondary.href}
                >
                  {mark(cms.secondary, shownSecondary.label)}
                </HeroCtaLink>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
