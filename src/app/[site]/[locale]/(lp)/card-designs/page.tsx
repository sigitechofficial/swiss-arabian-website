import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StorefrontShell } from "@brand-ui";
import { CardDesigns } from "@/features/landing-pages/card-designs/CardDesigns";
import { cardDesignsShown } from "@/features/landing-pages/card-designs/onDevSite";
import { getBrand } from "@/lib/brand";

/**
 * Product card designs side by side, for the Swiss Arabian team to choose from (owner, 2026-12-25).
 * Only on this computer and the dev site; goes, with its footer link, once a card is chosen.
 */
export const metadata: Metadata = {
  title: "Product card designs",
  robots: { index: false, follow: false },
};

export default function CardDesignsPage() {
  if (!cardDesignsShown() || getBrand().code !== "SWISS_ARABIAN") notFound();
  return (
    <StorefrontShell>
      <CardDesigns />
    </StorefrontShell>
  );
}
