import { NextResponse } from "next/server";
import { siteCapabilitiesSecret, signedSiteCapabilityReport } from "@/lib/site/siteCapabilities";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * The backend's "Check again" (admin): this build's capability report, signed with
 * SITE_REVALIDATE_SECRET so the backend knows it comes from this website. Holds nothing secret
 * (feature switches, section types, page paths).
 */
export function GET() {
  const secret = siteCapabilitiesSecret();
  if (!secret) {
    return NextResponse.json(
      { message: "Site reports are not set up on this website" },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
  const { body, headers } = signedSiteCapabilityReport(secret);
  return new NextResponse(body, { headers: { ...headers, "cache-control": "no-store" } });
}
