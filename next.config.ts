import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import os from "node:os";
import path from "node:path";
import { REMOTE_IMAGE_PATTERNS } from "./src/lib/images/remoteImagePatterns";
import { brandForCode, DEFAULT_BRAND_CODE } from "./src/lib/brand/registry";
import { messageLocaleFiles } from "./src/lib/i18n/messageLocaleFiles";

/**
 * The brand's UI (`@brand-ui`) is chosen at build time: one deployment per brand,
 * so each bundle holds only its own design system. See src/brands/README.md.
 */
const BRAND_UI_THEME =
  brandForCode(process.env.NEXT_PUBLIC_STOREFRONT_BRAND_CODE ?? DEFAULT_BRAND_CODE)?.themeKey ??
  "swiss-arabian";

/** LAN / Tailscale IPv4s so `http://192.168.x.x:3004` works in `next dev`. */
function lanDevOrigins(): string[] {
  const hosts = new Set<string>();
  for (const addrs of Object.values(os.networkInterfaces())) {
    for (const addr of addrs ?? []) {
      if (addr.family === "IPv4" && !addr.internal) {
        hosts.add(addr.address);
      }
    }
  }
  return [...hosts];
}

/**
 * Dev-only reference routes (`src/app/[site]/[locale]/(dev)/**\/page.dev.tsx`: the
 * Sapil kit / preview for the visual diff) are routes only in `next dev`, in a
 * Sapil build, or with SAPIL_KIT=1. A Swiss Arabian build has no such route,
 * so it ships none of the Sapil kit code.
 */
function sapilKitRoutes(phase: string): boolean {
  return (
    phase === PHASE_DEVELOPMENT_SERVER ||
    BRAND_UI_THEME === "sapil" ||
    process.env.SAPIL_KIT === "1"
  );
}

function devRouteExtensions(phase: string): string[] {
  return sapilKitRoutes(phase) ? ["dev.tsx"] : [];
}

/**
 * The page's one Tailwind entry (`@brand-styles`, imported by the root layouts): the brand's own
 * `src/brands/<theme>/styles.css`. One build per page, so every utility is emitted once and every
 * variant sorts after the plain utilities (UAE-G478). Where the Sapil kit routes exist (next dev, or
 * SAPIL_KIT=1) Sapil's entry is used: it is the platform's styles plus Sapil's design system, so a
 * Swiss Arabian page looks the same with it and the kit is styled.
 */
function brandStyles(phase: string): string {
  const theme = sapilKitRoutes(phase) ? "sapil" : BRAND_UI_THEME;
  return `./src/brands/${theme}/styles.css`;
}

/** NEXT_PUBLIC_LOCAL_DEV_HOSTS: comma-separated tunnel names, e.g. name.ngrok-free.dev. */
function localDevHosts(): string[] {
  return (process.env.NEXT_PUBLIC_LOCAL_DEV_HOSTS ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
}

const nextConfig = (phase: string): NextConfig => ({
  // The languages this brand's website can show: its message files (src/lib/i18n/messageLocaleFiles.ts).
  // Which of them a market serves is the market's language list in the admin.
  env: {
    STOREFRONT_MESSAGE_LOCALES: messageLocaleFiles(process.cwd(), BRAND_UI_THEME).join(","),
  },
  pageExtensions: ["tsx", "ts", "jsx", "js", ...devRouteExtensions(phase)],
  // Git worktrees share the main checkout's node_modules through a junction, which
  // Turbopack rejects unless its root covers it. Opt-in only (unset in CI and deploys).
  turbopack: {
    ...(process.env.TURBOPACK_ROOT ? { root: process.env.TURBOPACK_ROOT } : {}),
    resolveAlias: {
      "@brand-ui/client": `./src/brands/${BRAND_UI_THEME}/brand-ui.client.ts`,
      "@brand-ui/home-sections": `./src/brands/${BRAND_UI_THEME}/homeSectionTypes.ts`,
      "@brand-ui": `./src/brands/${BRAND_UI_THEME}/brand-ui.ts`,
      "@brand-styles": brandStyles(phase),
    },
  },
  // Next.js 16.3 fails to emit `.next/next-server.js.nft.json` when
  // `output: "standalone"` is combined with Vercel's build adapter, which
  // breaks Vercel's `onBuildComplete` step with an ENOENT on that file
  // (https://github.com/vercel/next.js/issues/96646). Standalone is only
  // needed for self-hosted/Docker builds, so skip it on Vercel — Vercel
  // already produces its own optimized deployment output.
  output: process.env.VERCEL ? undefined : "standalone",
  // The subscription page prototypes are read from disk, so the server image must hold them.
  outputFileTracingIncludes: {
    "/api/subscription-designs/*": ["./prototypes/subscriptions/*.html"],
  },
  // Every replica of a brand's website shares one server cache (pages, data,
  // optimized images) and one record of revalidated tags (cache-handler.cjs;
  // deployment plan W1). No per-replica memory cache in front of it.
  cacheHandler: path.resolve(process.cwd(), "cache-handler.cjs"),
  cacheMaxMemorySize: 0,
  // Version skew protection across replicas and rolling releases: the build's
  // commit (set by the image build), so a browser on an older release reloads.
  ...(process.env.NEXT_DEPLOYMENT_ID ? { deploymentId: process.env.NEXT_DEPLOYMENT_ID } : {}),
  // proxyClientMaxBodySize: proxy.ts runs in front of /api too, and by default passes on only the first
  // 10 MB of a request: a form with a few files (4 of 5 MB at most) arrived cut off.
  experimental: { globalNotFound: true, proxyClientMaxBodySize: "30mb" },
  allowedDevOrigins: [
    ...lanDevOrigins(),
    "127.0.0.1",
    "localhost",
    // Local brand aliases: sp.localhost (Sapil), sa.localhost (Swiss Arabian).
    "*.localhost",
    "uae.swissarabian.com",
    // This machine's tunnel names for phone testing, from the same setting the shop reads to
    // treat them as local (src/lib/api/storefrontHost.ts). Dev server only; never in code.
    ...localDevHosts(),
  ],
  // Stripe Elements renders in a js.stripe.com iframe and fetches our brand
  // font cross-origin, which browsers only allow with a CORS header.
  async headers() {
    return [
      {
        source: "/fonts/:path*",
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      },
      // Paymob's card script, served by us (D217). Its folder is its version and the page checks
      // its hash, so browsers may keep it for a year: a new release is a new address.
      {
        source: "/assets/payments/paymob-pixel/:version/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  images: {
    // Optimized images go to the shared cache too.
    customCacheHandler: true,
    qualities: [75, 90, 95],
    // Shared with <MediaImage>, which serves other hosts unoptimized.
    remotePatterns: REMOTE_IMAGE_PATTERNS,
  },
});

export default nextConfig;
