"use client";

import { ContentText, contentOr } from "@/lib/i18n/ContentLanguage";
import { useId } from "react";
import type { ReactNode } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  story,
  storyBg,
  storyCta,
  storyEyebrow,
  storyInner,
  storyScrim,
  storyText,
  storyTextTeaser,
  storyTitle,
} from "@/styles/landingChrome";

const DEFAULT_STORY_IMAGE =
  "https://swissarabian.com/cdn/shop/files/Our-story-banner-for-homepage-_desktop_1024x1024.jpg?v=1706165511";

/**
 * Every text comes from the caller: the CMS section, or `LandingStoryHouse` with the
 * translated house copy. Nothing is filled in here, so an eyebrow or body the admin left
 * empty stays empty instead of showing built-in English on every language (UAE C84).
 */
export type LandingStoryProps = {
  eyebrow?: string | null;
  heading: ReactNode;
  body?: string | null;
  imageUrl?: string | null;
  imageAlt?: string | null;
  ctaHref?: string | null;
  ctaLabel?: string | null;
};

export function LandingStory({
  eyebrow,
  heading,
  body,
  imageUrl,
  imageAlt,
  ctaHref,
  ctaLabel,
}: LandingStoryProps) {
  // One id per section instance: a page may show the same section twice (UAE-G880).
  const titleId = useId();
  const t = useShopCopy();
  const bg = imageUrl?.trim() || DEFAULT_STORY_IMAGE;
  const label = ctaLabel?.trim() || t("landing.story.readMore");
  // "Read more" alone tells search engines and screen readers nothing: name what it opens.
  const linkContext = typeof heading === "string" && heading.trim() ? heading.trim() : null;

  return (
    <section className={story} id="story" aria-labelledby={titleId}>
      <div
        className={storyBg}
        id="storyBg"
        // Named only by the CMS's own alt text; without one the picture is decoration.
        {...(imageAlt ? { role: "img", "aria-label": imageAlt } : { "aria-hidden": true })}
        style={{ backgroundImage: `url("${bg}")` }}
      />
      <div className={storyScrim} aria-hidden="true" />
      <div className={storyInner}>
        {eyebrow?.trim() ? <p className={storyEyebrow}><ContentText>{eyebrow}</ContentText></p> : null}
        <h2 className={storyTitle} id={titleId}>
          <ContentText>{heading}</ContentText>
        </h2>
        {body?.trim() ? (
          // On phones a long text becomes a short teaser when the full story is one tap away.
          <p className={ctaHref ? `${storyText} ${storyTextTeaser}` : storyText}><ContentText>{body}</ContentText></p>
        ) : null}
        {ctaHref ? (
          <LocaleLink className={storyCta} href={ctaHref}>
            {contentOr(ctaLabel, label)}
            {linkContext ? <span className="sr-only">: {linkContext}</span> : null}
          </LocaleLink>
        ) : null}
      </div>
    </section>
  );
}

/** The built-in homepage's story (used only when the content service cannot be reached). */
export function LandingStoryHouse() {
  const t = useShopCopy();
  return (
    <LandingStory
      eyebrow={t("landing.story.eyebrow")}
      heading={t("landing.story.heading")}
      body={t("landing.story.body")}
      imageAlt={t("landing.story.imageAlt")}
      ctaHref="/our-story"
    />
  );
}
