import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { appEnv } from "@/lib/config/runtime";
import { designPreviewAllowed } from "@/lib/site/pageDesigns";
import { DesignPreviewPage } from "@brand-ui";

/** The team's preview of the Design 2 checkout (Sapil v2), in the checkout frame: this computer and the dev site only. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true } };

export default function DesignPreviewCheckoutPage() {
  if (!designPreviewAllowed(appEnv())) notFound();
  return <DesignPreviewPage page="checkout" />;
}
