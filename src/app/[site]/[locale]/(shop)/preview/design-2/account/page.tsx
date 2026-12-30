import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AuthGuard } from "@/components/guards/AuthGuard";
import { appEnv } from "@/lib/config/runtime";
import { designPreviewAllowed } from "@/lib/site/pageDesigns";
import { DesignPreviewPage, PageLoading } from "@brand-ui";

/** The team's preview of the Design 2 account overview (Sapil v2), signed in: this computer and the dev site only. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true } };

export default function DesignPreviewAccountPage() {
  if (!designPreviewAllowed(appEnv())) notFound();
  return (
    <AuthGuard requireAuth checking={<PageLoading labelKey="session" fill />} redirecting={<PageLoading labelKey="redirecting" fill />}>
      <DesignPreviewPage page="account" />
    </AuthGuard>
  );
}
