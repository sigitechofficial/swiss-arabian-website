"use client";

import { ContentText } from "@/lib/i18n/ContentLanguage";
import { useId } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import { Button, Wrap } from "../../ui";
import { SapilLink } from "../shared/SapilLink";
import type { BrandStory } from "./cmsSections";
import { HomeSection } from "./HomeParts";

/** v9 "About" (BRAND_STORY): photograph, story, three facts, a call to action. */
export function AboutBlock({ story }: { story: BrandStory }) {
  const headingId = useId();
  return (
    <HomeSection id="about" band labelledBy={headingId}>
      <Wrap className="grid grid-cols-[minmax(0,6fr)_minmax(0,5fr)] gap-[72px] items-center max-900:grid-cols-1 max-900:gap-[40px]">
        {story.image ? (
          <div className="relative aspect-[5/6] rounded-[24px] overflow-hidden">
            <MediaImage src={story.image} alt={story.alt} fill sizes="(max-width: 900px) 100vw, 55vw" className="object-cover" />
          </div>
        ) : null}
        <div className={story.image ? undefined : "col-span-full max-w-[720px]"}>
          <p id={headingId} role="heading" aria-level={2} className="sapil-h text-[18px] max-749:text-[16px] font-[500] !leading-[1.15] !tracking-[.02em] mb-[16px]">
            <ContentText>{story.heading}</ContentText>
          </p>
          {story.paragraphs.map((p, i) => (
            <p key={i} className="text-sapil-ink-2 text-[15px] mb-[16px] max-w-[52ch]">
              <ContentText>{p}</ContentText>
            </p>
          ))}
          {/* No figures (57 fragrances, 7 rooms, 30+ years): owner 2026-12-30, no stats on any page. */}
          {story.cta ? (
            <Button href={story.cta.href} LinkComponent={SapilLink}>
              <ContentText>{story.cta.label}</ContentText>
            </Button>
          ) : null}
        </div>
      </Wrap>
    </HomeSection>
  );
}
