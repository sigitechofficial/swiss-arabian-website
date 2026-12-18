import { isOptimizableImageSrc } from "@/lib/images/remoteImagePatterns";

/** Widths the image optimiser serves (next.config deviceSizes) for an article's body pictures. */
const WIDTHS = [640, 750, 828, 1080, 1200] as const;
/** The article column is 720px wide at most; on phones the picture spans the screen. */
const SIZES = "(max-width: 768px) 100vw, 720px";

function optimised(src: string, width: number): string {
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;
}

/**
 * Pictures in an article's body (G935): each one is sent at the size the screen needs (srcset
 * through the image optimiser for our own hosts) and loads when it comes into view. A picture on a
 * host the optimiser does not serve keeps its address but still loads lazily. The first picture
 * loads at once (it may be what the reader sees first).
 */
export function responsiveArticleHtml(html: string): string {
  let index = 0;
  return html.replace(/<img\b([^>]*?)\/?>/gi, (whole, attrs: string) => {
    const src = /\ssrc\s*=\s*["']([^"']+)["']/i.exec(` ${attrs}`)?.[1];
    if (!src) return whole;
    const first = index === 0;
    index += 1;
    let rest = attrs
      .replace(/\s(?:srcset|sizes|loading|decoding|fetchpriority)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .trim();
    const lazy = first ? ' loading="eager" decoding="async"' : ' loading="lazy" decoding="async"';
    if (!isOptimizableImageSrc(src)) return `<img ${rest}${lazy}>`;
    rest = rest.replace(/\ssrc\s*=\s*["'][^"']+["']/i, "").replace(/^src\s*=\s*["'][^"']+["']/i, "").trim();
    const srcset = WIDTHS.map((w) => `${optimised(src, w)} ${w}w`).join(", ");
    return `<img src="${optimised(src, 828)}" srcset="${srcset}" sizes="${SIZES}"${rest ? ` ${rest}` : ""}${lazy}>`;
  });
}
