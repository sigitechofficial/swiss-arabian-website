import { getBrand } from "@/lib/brand";
import { hostFromSiteKey } from "@/lib/site/siteKey";
import { webAppManifest } from "@/lib/site/webAppManifest";

/** Rebuilt at most once an hour per website address (no request data is read). */
export const revalidate = 3600;

/** Rendered per address on first request (no build-time environment, W4). */
export function generateStaticParams(): Array<{ site: string }> {
  return [];
}

/**
 * `/manifest.webmanifest` of each website address (the proxy rewrites it to
 * `/<site>/manifest.webmanifest`): the brand's name, colours and icons (UAE-G879).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ site: string }> },
) {
  const host = hostFromSiteKey((await params).site);
  if (!host) return new Response("Not found", { status: 404 });
  return new Response(JSON.stringify(webAppManifest(getBrand(host))), {
    headers: { "content-type": "application/manifest+json; charset=utf-8" },
  });
}
