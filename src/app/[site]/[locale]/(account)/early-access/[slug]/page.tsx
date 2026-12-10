import type { Metadata } from "next";
import { EarlyAccessGate } from "@/features/subscriptions/components/EarlyAccessGate";
import { ProductDetailPageView } from "@brand-ui";

/**
 * A launch's product page for subscribers with early access (signed in; the account layout's guard
 * asks for sign-in). Never prerendered, never cached, never indexed: the product stays out of the
 * public catalogue, search and the sitemap until its public date.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default async function EarlyAccessProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <EarlyAccessGate slug={slug}>
      <ProductDetailPageView product={null} serverZoneCode={null} slug={slug} share={null} />
    </EarlyAccessGate>
  );
}
