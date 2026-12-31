import type { ReactNode } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import type { CatalogBannerSlide } from "@/features/catalog/api/catalog.service";
import { BannerSlideshow } from "@/features/catalog/components/catalog/BannerSlideshow";

import { cx, tintStyle, type SapilLinkComponent, type SapilTint } from "../../ui/shared";
import { BottleTrio } from "./BottleTrio";

/**
 * v9 `.coll-hero`: the collection's own banner. Copy on the start side (kicker,
 * Gloock name, tagline, story, meta pills, CTAs); a campaign photo with
 * the hero bottle on its tile, or three bottles when there is no photo.
 */
export function CollectionHero({
  eyebrow: _eyebrow,
  title,
  tagline,
  story,
  meta: _meta,
  ctas: _ctas,
  color: _color,
  photo,
  photoAlt,
  photoSlides,
  heroBottle,
  trio,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  tagline?: ReactNode;
  story?: ReactNode;
  /** `.ch-meta` pills ("6 fragrances", "From AED 45") */
  meta: ReactNode[];
  ctas?: ReactNode;
  color: SapilTint;
  photo?: string | null;
  photoAlt?: string;
  /**
   * The collection's banner slides (admin "Banners": phone / tablet / desktop art). Shown in the
   * photo box; two or more as a slideshow. Empty: `photo`, else the bottles.
   */
  photoSlides?: CatalogBannerSlide[];
  /** Hero bottle on its tile over the photo. */
  heroBottle?: { image: string; tile: SapilTint } | null;
  /** Bottles when there's no photo. */
  trio: string[];
}) {
  // The collection's own banner photos (admin "Banners": phone, tablet and desktop art), full width as
  // Swiss Arabian's collection banners, about 312px tall at 1200px; the title and line under it.
  if (photoSlides?.length) {
    return (
      <header className="mt-[16px] mb-[12px]">
        <div className="relative w-full aspect-[3840/1000] max-900:aspect-[535/690] overflow-hidden rounded-[24px] bg-sapil-sand max-900:rounded-[20px]">
          <BannerSlideshow
            slides={photoSlides}
            fallbackAlt={photoAlt ?? ""}
            sizes="(max-width: 900px) 100vw, 1200px"
            className="absolute inset-0 h-full"
            pictureClassName="block h-full w-full"
            imgClassName="h-full w-full object-cover"
          />
        </div>
        <div className="text-center mt-[20px] max-900:mt-[14px]">
          <h1 className="font-sapil-display font-[400] text-[clamp(26px,2.6vw,38px)] leading-[1.1] max-900:text-[26px]">{title}</h1>
          {tagline ? <p className="font-sapil-serif text-[16px] text-sapil-ink-2 mt-[6px] max-900:text-[15px]">{tagline}</p> : null}
          {story ? <div className="text-[14px] text-sapil-ink-2 max-w-[70ch] mx-auto mt-[6px]">{story}</div> : null}
        </div>
      </header>
    );
  }

  return (
    <header
      // Black, as the shop's banner (owner 2026-12-31: "too simple"); `--hc` also frames the hero bottle.
      style={tintStyle("--hc", "black")}
      // Compact, every part kept (owner 2026-12-30: the products come into the first view; v9 was 460px+).
      className="relative grid grid-cols-[minmax(0,1fr)_auto] gap-[32px] items-center bg-[var(--hc)] text-white rounded-[24px] min-h-[312px] py-[32px] pe-[32px] ps-[56px] mt-[16px] mb-[12px] overflow-hidden max-900:grid-cols-[minmax(0,1fr)_auto] max-900:min-h-[180px] max-900:pt-[20px] max-900:ps-[20px] max-900:pe-[12px] max-900:pb-[20px] max-900:gap-[8px] max-900:rounded-[20px]"
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 end-0 w-[60%] bg-[radial-gradient(closest-side,rgba(255,246,239,.30),rgba(255,246,239,.08)_60%,transparent)] max-900:hidden" />
      <div className="relative">
        <h1 className="font-sapil-display font-[400] text-[clamp(32px,3.6vw,52px)] leading-[1.05] mt-[4px] mb-[12px] text-white max-900:text-[30px]">
          {title}
        </h1>
        {tagline ? (
          <p className="font-sapil-serif text-[16px] text-white/80 mb-[8px] max-900:text-[15px]">{tagline}</p>
        ) : null}
        {story ? <div className="text-[14px] text-white/70 max-w-[70ch] [&_a]:text-white">{story}</div> : null}
        {/* No counts, from-prices or buttons in the banner (owner 2026-12-30, Sapil team): its title, line
            and story only. */}
      </div>
      {photo ? (
        <div className="relative h-full min-h-[248px] w-[420px] max-1100:w-[340px] max-900:min-h-[150px] max-900:w-[170px] max-480:min-h-[120px] max-480:w-[130px]">
          <MediaImage
            src={photo}
            alt={photoAlt ?? ""}
            fill
            sizes="(max-width: 900px) 100vw, 600px"
            loading="eager"
            fetchPriority="high"
            className="object-cover rounded-[24px]"
          />
          {heroBottle ? (
            <span
              style={tintStyle("--sapil-tile", heroBottle.tile)}
              className="absolute -start-[28px] -bottom-[20px] w-[38%] aspect-[1/1.2] rounded-[20px] bg-sapil-tile grid place-items-center border-[8px] border-[var(--hc)] shadow-sapil-lg max-900:start-[12px] max-900:bottom-[12px] max-900:w-[34%] max-900:border-[6px]"
            >
              <MediaImage
                src={heroBottle.image}
                alt=""
                width={300}
                height={360}
                sizes="200px"
                className="h-[84%] w-auto object-contain [filter:drop-shadow(0_12px_12px_rgba(22,20,15,.18))]"
              />
            </span>
          ) : null}
        </div>
      ) : (
        <BottleTrio
          images={trio}
          eager
          bottom="4%"
          height="86%"
          shadow="drop-shadow(0 24px 24px rgba(0,0,0,.55))"
          sizes="(max-width: 900px) 50vw, 360px"
          // The bottles at the banner's end, as the shop banner (owner 2026-12-31: on the far right, never in the middle).
          className={cx("relative block h-[250px] w-[460px] max-1100:w-[380px] max-1100:h-[220px] max-900:h-[150px] max-900:w-[170px] max-480:h-[120px] max-480:w-[130px]")}
        />
      )}
    </header>
  );
}

/** v9 `.coll-notes`: "Signature notes" + note pills linking to the shop filtered by that note. */
export function CollectionNotes({
  label,
  notes,
  LinkComponent,
}: {
  label: ReactNode;
  notes: { label: string; href: string; color: SapilTint }[];
  LinkComponent: SapilLinkComponent;
}) {
  if (!notes.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-[8px] mb-[8px] max-900:flex-nowrap max-900:overflow-x-auto max-900:[scrollbar-width:none] max-900:-mx-sapil-gut max-900:px-sapil-gut max-900:mb-[4px]">
      <span className="text-[12px] font-[500] tracking-[.08em] uppercase text-sapil-ink-2 me-[8px] flex-none">{label}</span>
      {notes.map((n) => (
        <LinkComponent
          key={n.href}
          href={n.href}
          style={tintStyle("--nc", n.color)}
          className="h-[38px] px-[18px] rounded-full bg-[var(--nc,#fff)] inline-flex items-center gap-[8px] text-[14px] font-[500] flex-none [transition:transform_.2s_var(--sapil-ease)] hover:[transform:translateY(-2px)]"
        >
          {n.label}
        </LinkComponent>
      ))}
    </div>
  );
}
