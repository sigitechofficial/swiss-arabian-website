import { MediaImage } from "@/components/ui/MediaImage";
import type { BlogJournalText } from "../data/blogContent";

/**
 * The Journal's header (Figma 796:6680): picture with overlay and centred text. The picture and
 * the words come from the admin (Website → Blog → Journal page, per language); the page passes the
 * website's own wording where the admin left a field empty (G1134). Never text written in code.
 */
export function BlogHero({
  eyebrow,
  title,
  subtitle,
  image,
  imageAlt,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string;
  imageAlt?: string;
}) {
  return (
    <section className="relative flex h-[300px] w-full flex-col items-center justify-center overflow-hidden sm:h-[360px] lg:h-[420px]">
      {image ? (
        <MediaImage src={image} alt={imageAlt ?? ""} fill preload className="object-cover object-center" sizes="100vw" />
      ) : (
        <div className="absolute inset-0 bg-sa-primary" aria-hidden />
      )}
      <div className="absolute inset-0 bg-[rgba(44,36,29,0.62)]" aria-hidden />
      <div className="relative z-[1] mx-auto flex max-w-[760px] flex-col items-center gap-3 px-6 text-center sm:gap-4">
        {eyebrow ? (
          <p className="text-caption font-semibold uppercase tracking-[0.28em] text-gold-light sm:tracking-[0.36em]">{eyebrow}</p>
        ) : null}
        <h1 className="font-sans text-[clamp(2.25rem,6vw,3.5rem)] font-normal leading-none text-white">{title}</h1>
        {subtitle ? <p className="max-w-[560px] text-body-sm leading-[1.7] text-white/85 sm:text-body">{subtitle}</p> : null}
      </div>
    </section>
  );
}

export type BlogHeroProps = Pick<BlogJournalText, "eyebrow" | "title" | "subtitle"> & { image: string; imageAlt?: string };
