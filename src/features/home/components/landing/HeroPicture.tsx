"use client";

import { getImageProps } from "next/image";
import { heroImg } from "@/styles/landingChrome";
import { isOptimizableImageSrc } from "@/lib/images/remoteImagePatterns";

/** The hero spans the full viewport width. */
const HERO_SIZES = "100vw";

/** Full-width responsive candidates for `src` via the optimiser, or the original file. */
function heroSource(src: string): { src: string; srcSet?: string } {
  if (!isOptimizableImageSrc(src)) return { src };
  const { props } = getImageProps({
    src,
    alt: "",
    fill: true,
    sizes: HERO_SIZES,
  });
  return { src: props.src, srcSet: props.srcSet };
}

/**
 * CMS hero media, the page's LCP image. Art-directed: the mobile image is a
 * different file, not a resize. Both are resized to the screen by the optimiser.
 */
export function HeroPicture({
  desktop,
  mobile,
  alt,
  objectPosition,
  fetchPriority = "high",
}: {
  desktop: string;
  mobile: string;
  alt: string;
  objectPosition?: string;
  fetchPriority?: "high" | "auto";
}) {
  const large = heroSource(desktop);
  const small = heroSource(mobile);
  return (
    <picture>
      <source
        media="(max-width: 700px)"
        srcSet={small.srcSet ?? small.src}
        sizes={HERO_SIZES}
      />
      <img
        className={heroImg}
        src={large.src}
        srcSet={large.srcSet}
        sizes={HERO_SIZES}
        alt={alt}
        style={objectPosition ? { objectPosition } : undefined}
        draggable={false}
        loading="eager"
        fetchPriority={fetchPriority}
      />
    </picture>
  );
}
