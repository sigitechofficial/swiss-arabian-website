import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { appEnv } from "@/lib/config/runtime";
import { designPreviewAllowed } from "@/lib/site/pageDesigns";
import { DesignPreviewPage } from "@brand-ui";

/** The team's preview of a Design 2 policy page (Sapil v2): this computer and the dev site only. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true } };

type Props = { params: Promise<{ handle: string }> };

export default async function DesignPreviewPolicyPage({ params }: Props) {
  if (!designPreviewAllowed(appEnv())) notFound();
  return <DesignPreviewPage page="policy" slug={(await params).handle} />;
}
