/* eslint-disable @next/next/no-img-element -- the one raw <img> for data photos: its files come from the image optimiser */
import type { ImgHTMLAttributes } from "react";
import { getImageProps } from "next/image";
import { isOptimizableImageSrc } from "@/lib/images/remoteImagePatterns";

export type SizedImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "width" | "height"> & {
  src: string;
  /**
   * The CSS width the picture is shown at, in px (the widest, where it changes with the screen). With no
   * `sizes`, the browser picks the 1x or 2x file of exactly this width; with `sizes`, the width-based set.
   */
  width: number;
  /** For pictures whose width follows the screen (a grid tile): the CSS `sizes` of the tile. */
  sizes?: string;
  /**
   * The picture's box height in px, where the markup reserves its box (menu and search tiles): then the
   * `width` and `height` attributes are written too, as before, so nothing moves while it loads.
   */
  height?: number;
  quality?: number;
};

/**
 * A catalogue, order, offer or review photo, downloaded at the size it is shown (UAE-G1173: bag thumbnails shown
 * 76-92 px wide downloaded the 1000 px catalogue photo, 38.7 KB instead of 3.2 KB, and stood blank on a phone).
 *
 * It renders a plain `<img>` with the same classes as before, so every layout that sizes `img` through its parent keeps
 * working, but `src` / `srcSet` point at the site's image optimiser (the files `<Image>` would load, one shared cache).
 * Hosts the optimiser can't serve (an SVG, an unknown host) are shown as sent, as `<MediaImage>` does.
 */
export function SizedImage({
  src,
  width,
  sizes,
  quality = 75,
  height,
  alt = "",
  loading = "lazy",
  decoding = "async",
  ...rest
}: SizedImageProps) {
  const box = height != null ? { width, height } : {};
  if (!isOptimizableImageSrc(src)) {
    return <img src={src} alt={alt} loading={loading} decoding={decoding} {...box} {...rest} />;
  }
  const { props } = getImageProps({ src, alt, width, height: width, quality, sizes });
  return (
    <img
      src={props.src}
      srcSet={props.srcSet}
      sizes={props.sizes}
      alt={alt}
      loading={loading}
      decoding={decoding}
      {...box}
      {...rest}
    />
  );
}
