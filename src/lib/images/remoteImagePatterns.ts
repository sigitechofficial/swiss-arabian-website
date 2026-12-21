/**
 * Single source of truth for which remote image URLs Next.js may optimize.
 * `next.config.ts` passes REMOTE_IMAGE_PATTERNS to `images.remotePatterns`,
 * and `<MediaImage>` uses `isOptimizableImageSrc` to fall back to an
 * unoptimized image for anything else, so an unknown host renders the image
 * instead of breaking the page.
 *
 * Kept free of path aliases and browser APIs: it is imported by next.config.ts.
 */

export type RemoteImagePattern = {
  protocol: "http" | "https";
  hostname: string;
  port?: string;
  /** Exact path or a prefix ending in `/**`. */
  pathname: string;
};

export function remotePatternFromBaseUrl(
  baseUrl: string | undefined,
  pathname: string,
): RemoteImagePattern | null {
  const raw = baseUrl?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw.includes("://") ? raw : `https://${raw}`);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return {
      protocol: url.protocol.replace(":", "") as "http" | "https",
      hostname: url.hostname,
      ...(url.port ? { port: url.port } : {}),
      pathname,
    };
  } catch {
    return null;
  }
}

// Catalog media is served on the website's own address (/catalog/media/…,
// forwarded to the backend), so no backend host is listed here.

export const REMOTE_IMAGE_PATTERNS: RemoteImagePattern[] = [
  { protocol: "https", hostname: "cdn.shopify.com", pathname: "/s/files/**" },
  {
    protocol: "https",
    hostname: "stswissarabiandev.blob.core.windows.net",
    pathname: "/catalog-images/**",
  },
  { protocol: "https", hostname: "swissarabian.com", pathname: "/cdn/shop/files/**" },
  // Sapil's Shopify files (its catalog and the demo seed point here until media moves to the platform).
  { protocol: "https", hostname: "sapil.com", pathname: "/cdn/shop/files/**" },
  // The UAE store's domain: most demo product images are here. Without it they were served
  // full size (≈300 KB PNG each) and the shop / collection LCP image waited for them.
  { protocol: "https", hostname: "uae.sapil.com", pathname: "/cdn/shop/files/**" },
];

function pathMatches(pattern: string, pathname: string): boolean {
  if (pattern.endsWith("/**")) return pathname.startsWith(pattern.slice(0, -2));
  return pathname === pattern;
}

/** Next.js refuses to optimize local/private addresses by default. */
function isLocalOrPrivateHost(hostname: string): boolean {
  if (hostname === "localhost" || hostname.endsWith(".localhost")) return true;
  if (hostname === "[::1]" || hostname === "::1") return true;
  const octets = hostname.split(".").map(Number);
  if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n))) return false;
  const [a, b] = octets as [number, number, number, number];
  return a === 127 || a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
}

/**
 * True when Next.js can optimize `src` with this configuration: a site-local
 * path, or a URL matching REMOTE_IMAGE_PATTERNS on a public host. SVGs are
 * never optimized (Next.js would refuse them).
 */
export function isOptimizableImageSrc(
  src: string,
  patterns: RemoteImagePattern[] = REMOTE_IMAGE_PATTERNS,
): boolean {
  const value = src.trim();
  if (!value) return false;
  // Already an optimiser URL (a tile whose picture was resized to check it loads, then drawn by
  // SizedImage): resizing it again asks the optimiser for its own output, which it refuses (400),
  // and the picture is blank (the menu's best sellers on Azure, 21 Dec). Shown as it is.
  if (/^\/_next\/image(\?|$)/.test(value)) return false;
  if (value.startsWith("/") && !value.startsWith("//")) {
    return !/\.svg($|\?)/i.test(value);
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (/\.svg$/i.test(url.pathname)) return false;
  if (isLocalOrPrivateHost(url.hostname)) return false;
  const protocol = url.protocol.replace(":", "");
  return patterns.some(
    (pattern) =>
      pattern.protocol === protocol &&
      pattern.hostname === url.hostname &&
      (pattern.port ?? "") === url.port &&
      pathMatches(pattern.pathname, url.pathname),
  );
}
