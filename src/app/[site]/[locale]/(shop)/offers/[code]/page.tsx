import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { apiGet } from "@/lib/api/apiClient";
import { ApiClientError } from "@/lib/api/apiError";
import { pageMetadata } from "@/lib/seo/pageSeo";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { storefrontContextQuery } from "@/lib/storefront/context";
import { OfferPageView } from "@brand-ui";

/** What the page head needs from the offer, in the page's language. */
type OfferHead = {
  publicTitle?: string;
  shortMessage?: string;
  activationType?: string;
  signInToUse?: boolean;
};

/**
 * The offer for this request's market and language, asked once per request (the page head and
 * the page share it, O2): found; missing (the page answers "not found", so empty offer pages
 * never get indexed); or unknown when the store could not be asked (the page still renders and
 * shows its own error).
 */
const loadOffer = cache(
  async (
    code: string,
  ): Promise<{ state: "found"; offer: OfferHead } | { state: "missing" } | { state: "unknown" }> => {
    const { locale, zoneCode, market } = await resolveRequestCatalogMarket();
    if (!zoneCode) return { state: "unknown" };
    try {
      const params = new URLSearchParams(storefrontContextQuery({ ...market, zoneCode }));
      params.set("locale", locale);
      const data = await apiGet<{ offer?: OfferHead | null; available?: boolean }>(
        `/storefront/promotions/offers/${encodeURIComponent(code)}?${params.toString()}`,
        { skipAuth: true },
      );
      return data && data.offer ? { state: "found", offer: data.offer } : { state: "missing" };
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 404) return { state: "missing" };
      return { state: "unknown" };
    }
  },
);

type Props = { params: Promise<{ code: string }> };

/**
 * The tab and search result say the offer (O2): its public name and short message in the page's
 * language, with the brand's title template. An offer only some shoppers can use (a code, or
 * signing in) is not indexed. Admin SEO for the page still wins (`pageMetadata`).
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = decodeURIComponent((await params).code);
  const loaded = await loadOffer(code);
  if (loaded.state !== "found") return {};
  const offer = loaded.offer;
  const title = offer.publicTitle?.trim();
  if (!title) return {};
  const base = await pageMetadata({
    path: `/offers/${encodeURIComponent(code)}`,
    title,
    description: offer.shortMessage?.trim() || undefined,
  });
  const limited = offer.activationType === "COUPON" || offer.signInToUse === true;
  return limited ? { ...base, robots: { index: false, follow: true } } : base;
}

export default async function OfferPage({ params }: Props) {
  const decoded = decodeURIComponent((await params).code);
  if ((await loadOffer(decoded)).state === "missing") notFound();
  return <OfferPageView code={decoded} />;
}
