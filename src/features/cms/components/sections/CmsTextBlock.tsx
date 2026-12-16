"use client";

import { pageContainer } from "@/styles/siteChrome";
import { ContentText } from "@/lib/i18n/ContentLanguage";
import {
  lead,
  homeTone,
  sectionBlock,
  sectionHead,
  sectionTitle,
} from "@/styles/landingChrome";
import { revealOnScroll } from "@/lib/motion/revealOnScroll";

export type CmsTextBlockData = {
  heading?: string | null;
  body?: string;
  alignment?: "left" | "center" | "right";
};

type Props = {
  data: CmsTextBlockData;
};

export function CmsTextBlock({ data }: Props) {
  const body = data.body?.trim();
  if (!body) return null;
  const heading = data.heading?.trim();
  // Stored as left / right, meant as the start and the end of the line: an Arabic page starts on
  // the right (UAE-G212: "Left" stayed on the left of the Arabic page).
  const align =
    data.alignment === "center"
      ? "text-center"
      : // The admin's "left" / "right" follow the reading direction, so one setting serves every
        // language: start and end (UAE-G872).
        data.alignment === "right"
        ? "text-end"
        : "text-start";

  return (
    <section ref={revealOnScroll} className={`${homeTone} ${sectionBlock}`}>
      <div className={`${pageContainer} ${align}`}>
        {heading ? (
          <header className={sectionHead} data-reveal>
            <h2 className={sectionTitle}><ContentText>{heading}</ContentText></h2>
          </header>
        ) : null}
        <p className={`${lead} whitespace-pre-wrap`}><ContentText>{body}</ContentText></p>
      </div>
    </section>
  );
}
