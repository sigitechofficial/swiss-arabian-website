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

/** Figma Page Hero — overlay + live text (915:7181). The cover is the page's largest picture: loaded first. */
export function BlogArticleHero({ image, imageAlt, eyebrow, title, subtitle, lang }: BlogArticleHeroProps) {
  return (
    <section
      lang={lang}
      className="relative flex min-h-[300px] w-full flex-col items-center justify-center gap-3 overflow-hidden px-4 py-10 sm:min-h-[360px] sm:gap-4 lg:min-h-[420px]"
    >
      {image ? (
        <MediaImage src={image} alt={imageAlt} fill preload quality={75} className="object-cover object-center" sizes="100vw" />
      ) : (
        <div className="absolute inset-0 bg-sa-primary" aria-hidden />
      )}
      <div className="absolute inset-0 bg-[rgba(44,36,29,0.62)]" aria-hidden />
      {eyebrow ? (
        <p className="relative z-[1] text-center text-caption font-semibold uppercase tracking-[0.36em] text-gold-light sm:tracking-[0.42em]">
          {eyebrow}
        </p>
      ) : null}
      <h1 className="relative z-[1] max-w-[min(90vw,1000px)] text-center font-sans text-[clamp(1.35rem,4.2vw,3rem)] font-normal uppercase leading-tight tracking-[0.12em] text-white sm:tracking-[0.18em]">
        {title}
      </h1>
      {subtitle ? (
        <p className="relative z-[1] max-w-[720px] text-center text-label leading-[1.6] text-white/85 sm:text-body">{subtitle}</p>
      ) : null}
    </section>
  );
}
