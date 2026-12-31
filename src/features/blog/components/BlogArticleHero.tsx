import { MediaImage } from "@/components/ui/MediaImage";

type BlogArticleHeroProps = {
  image: string;
  imageAlt: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  /** The article's language when it differs from the page's (no translation yet). */
  lang?: string;
};

/**
 * The article's head: section, title and summary on the page colour, then the cover shown whole.
 * Swiss Arabian covers are brand graphics with the logo and words inside the picture, in 4:3, 3:2
 * and 16:9, so the cover is never cropped or put behind text (decision D26). The frame keeps one
 * shape so nothing moves while the picture loads; the cover is the page's largest picture and
 * loads first. On tablets and laptops the picture is 480px wide at most, so the article starts on
 * the first screen of a laptop (owner, 2026-12-31).
 */
export function BlogArticleHero({ image, imageAlt, eyebrow, title, subtitle, lang }: BlogArticleHeroProps) {
  return (
    <header lang={lang} className="w-full">
      <div className="mx-auto flex max-w-[900px] flex-col items-center gap-1.5 px-4 pt-5 pb-4 text-center sm:pt-6">
        {eyebrow ? (
          <p className="text-caption font-medium uppercase tracking-[0.16em] text-terra">{eyebrow}</p>
        ) : null}
        <h1 className="font-sans text-title font-normal leading-7 text-balance text-sa-primary md:text-title-lg md:leading-8">
          {title}
        </h1>
        {subtitle ? <p className="text-balance text-label leading-5.5 text-sa-muted md:text-body-sm">{subtitle}</p> : null}
      </div>
      {image ? (
        <figure className="mx-auto w-full max-w-120 px-4 sm:px-0">
          <div className="relative aspect-[3/2] w-full overflow-hidden bg-sa-surface">
            <MediaImage
              src={image}
              alt={imageAlt}
              fill
              preload
              quality={80}
              className="object-contain"
              sizes="(max-width: 512px) 100vw, 480px"
            />
          </div>
        </figure>
      ) : null}
    </header>
  );
}
