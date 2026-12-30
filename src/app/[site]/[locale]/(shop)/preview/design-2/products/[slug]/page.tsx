import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { appEnv } from "@/lib/config/runtime";
import { designPreviewAllowed } from "@/lib/site/pageDesigns";
import { DesignPreviewPage } from "@brand-ui";

/** The team's preview of a Design 2 product page (Sapil v2): this computer and the dev site only. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true } };

type Props = { params: Promise<{ slug: string }> };

export default async function DesignPreviewProductPage({ params }: Props) {
  if (!designPreviewAllowed(appEnv())) notFound();
  return <DesignPreviewPage page="product" slug={(await params).slug} />;
}
