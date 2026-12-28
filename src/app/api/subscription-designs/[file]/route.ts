import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { cardDesignsShown } from "@/features/landing-pages/card-designs/onDevSite";
import { isDesignFile } from "@/features/landing-pages/subscription-designs/designFiles";
import { getBrand } from "@/lib/brand";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * GET /api/subscription-designs/<file>: the subscription page prototypes. They send nothing and sell
 * nothing. Only on this computer and the Swiss Arabian dev site, never a real store.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!cardDesignsShown() || getBrand().code !== "SWISS_ARABIAN" || !isDesignFile(file)) {
    return new NextResponse("Not found", { status: 404 });
  }
  const html = await readFile(path.join(process.cwd(), "prototypes", "subscriptions", file), "utf8");
  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
