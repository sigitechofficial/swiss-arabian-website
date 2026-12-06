import { forwardStorefrontAuth } from "@/lib/auth/server/storefrontAuthForward";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * The browser's `/storefront/auth/*` calls (src/proxy.ts sends them here): the
 * shopper's session is kept in a first-party httpOnly cookie, never in the page
 * (src/lib/auth/server/storefrontAuthForward.ts, UAE-G369).
 */
type Params = { params: Promise<{ path?: string[] }> };

async function handle(request: Request, { params }: Params): Promise<Response> {
  const { path = [] } = await params;
  return forwardStorefrontAuth(request, path);
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
