import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { appEnv } from "@/lib/config/runtime";
import { designPreviewAllowed } from "@/lib/site/pageDesigns";
import { DesignPreviewHome } from "@brand-ui";

/**
 * The team's preview of the Design 2 home page (Sapil v2) before a market switches it on under
 * Website -> Page designs: this computer and the dev site only, never indexed, never prerendered.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true } };

export default function DesignPreviewHomePage() {
  if (!designPreviewAllowed(appEnv())) notFound();
  return <DesignPreviewHome />;
}
