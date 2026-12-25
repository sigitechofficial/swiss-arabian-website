import { CheckoutStateShell } from "@/features/checkout/components/CheckoutStateShell";
import type { StoryContent } from "../utils/storySections";

/** A banner picture: the full width of the column, rounded, never stretched. */
const heroPicture =
  "[&_img]:block [&_img]:h-auto [&_img]:w-full [&_img]:rounded-[var(--radius-lg,4px)] [&_img]:shadow-[0_8px_28px_rgba(0,0,0,0.04)]";

/**
 * `/our-story` from the market's own story page: its banner (the wide picture on larger screens,
 * the square one on phones, as the old store showed them), then each chapter as a picture beside
 * its words, sides alternating on larger screens, and a chapter without a picture as a closing
 * statement. The words and pictures are the market's (Pages & policies); the frame is the shop's.
 */
export function StoryPageView({ title, content }: { title: string; content: StoryContent }) {
  const { hero } = content;
  return (
    <CheckoutStateShell current={title}>
      <article className="mx-auto flex w-full max-w-[1100px] flex-col gap-[clamp(2.5rem,6vw,4.5rem)] pt-4 pb-20">
        {hero ? (
          <header className="flex flex-col gap-4">
            {/* The banner shows the title; the heading names the page for everyone else. */}
            <h1 className="sr-only">{title}</h1>
            <div
              className={`${heroPicture} ${hero.phone ? "max-sm:hidden" : ""}`}
              dangerouslySetInnerHTML={{ __html: hero.wide }}
            />
            {hero.phone ? (
              <div className={`${heroPicture} sm:hidden`} dangerouslySetInnerHTML={{ __html: hero.phone }} />
            ) : null}
            {content.extraHero.map((picture, index) => (
              <div key={index} className={heroPicture} dangerouslySetInnerHTML={{ __html: picture }} />
            ))}
          </header>
        ) : (
          <h1 className="capitalize m-0 text-center font-[family-name:var(--font-display)] text-[clamp(1.9rem,3.4vw,2.6rem)] font-normal text-[var(--ink)]">
            {title}
          </h1>
        )}

        {content.chapters.map((chapter, index) =>
          chapter.imagesHtml ? (
            <section
              key={index}
              className="grid items-center gap-6 md:grid-cols-2 md:gap-[clamp(2rem,5vw,4rem)]"
            >
              <div
                className={`${heroPicture} [&_img]:aspect-[4/3] [&_img]:object-cover ${index % 2 ? "md:order-2" : ""}`}
                dangerouslySetInnerHTML={{ __html: chapter.imagesHtml }}
              />
              <div className="flex flex-col gap-3">
                {chapter.titleHtml ? (
                  <h2
                    className="m-0 font-[family-name:var(--font-display)] text-[clamp(1.375rem,2.2vw,1.75rem)] leading-[1.2] font-normal tracking-[0.02em] text-[var(--ink)]"
                    dangerouslySetInnerHTML={{ __html: chapter.titleHtml }}
                  />
                ) : null}
                {chapter.bodyHtml ? (
                  <div className="site-page-body text-body! leading-[1.8]!" dangerouslySetInnerHTML={{ __html: chapter.bodyHtml }} />
                ) : null}
              </div>
            </section>
          ) : (
            <section
              key={index}
              className="mx-auto flex max-w-[720px] flex-col items-center gap-4 rounded-[var(--radius-lg,4px)] bg-white px-6 py-10 text-center shadow-[0_8px_28px_rgba(0,0,0,0.04)] sm:px-12 sm:py-14"
            >
              {chapter.titleHtml ? (
                <h2
                  className="m-0 text-caption font-semibold tracking-[0.14em] text-copper uppercase"
                  dangerouslySetInnerHTML={{ __html: chapter.titleHtml }}
                />
              ) : null}
              {chapter.bodyHtml ? (
                <div
                  className="site-page-body font-[family-name:var(--font-display)] text-[clamp(1.1rem,1.8vw,1.35rem)]! leading-[1.6]! text-[var(--ink)]!"
                  dangerouslySetInnerHTML={{ __html: chapter.bodyHtml }}
                />
              ) : null}
            </section>
          ),
        )}
      </article>
    </CheckoutStateShell>
  );
}
