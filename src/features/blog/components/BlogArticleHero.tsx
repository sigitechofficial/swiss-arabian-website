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
 * loads first.
 */
export function BlogArticleHero({ image, imageAlt, eyebrow, title, subtitle, lang }: BlogArticleHeroProps) {
  return (
    <header lang={lang} className="w-full">
      <div className="mx-auto flex max-w-[900px] flex-col items-center gap-3 px-4 pt-10 pb-6 text-center sm:gap-4 sm:pt-14 sm:pb-8">
        {eyebrow ? (
          <p className="text-caption font-semibold uppercase tracking-[0.36em] text-terra sm:tracking-[0.42em]">{eyebrow}</p>
        ) : null}
        <h1 className="font-sans text-[clamp(1.5rem,4.2vw,2.75rem)] font-normal leading-tight tracking-[0.04em] text-sa-primary">
          {title}
        </h1>
        {subtitle ? <p className="max-w-[720px] text-label leading-[1.6] text-sa-muted sm:text-body">{subtitle}</p> : null}
      </div>
      {image ? (
        <figure className="mx-auto w-full max-w-[1080px] px-4 sm:px-6">
          <div className="relative aspect-[3/2] w-full overflow-hidden bg-sa-surface">
            <MediaImage
              src={image}
              alt={imageAlt}
              fill
              preload
              quality={80}
              className="object-contain"
              sizes="(max-width: 1080px) 100vw, 1080px"
            />
          </div>
        </figure>
      ) : null}
    </header>
  );
}
