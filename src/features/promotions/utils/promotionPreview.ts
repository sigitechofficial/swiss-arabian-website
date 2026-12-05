/**
 * Discount preview from the admin (2026-12-03). The admin opens the site with
 * `?promo_preview=<signed token>` (in its preview frame); every API call then sends the token in
 * `x-promotion-preview`, and the backend draws that discount's slides, banners and top bar
 * messages (draft too) as if it were live at the chosen moment. Kept for the tab (session
 * storage) so moving around the site inside the frame keeps the preview. The token is signed
 * and short-lived; a bad or old one is simply ignored by the backend.
 */
export const PROMOTION_PREVIEW_PARAM = "promo_preview";
export const PROMOTION_PREVIEW_HEADER = "x-promotion-preview";
const STORAGE_KEY = "sa.promotionPreview";

let cached: string | null | undefined;

/** Pure part, for tests: the token from the address, else the one kept for the tab. */
export function resolvePromotionPreview(
  search: string,
  kept: string | null,
): { token: string | null; keep: string | null | undefined } {
  const fromAddress = new URLSearchParams(search).get(PROMOTION_PREVIEW_PARAM)?.trim();
  if (fromAddress === "off") return { token: null, keep: null };
  if (fromAddress) return { token: fromAddress, keep: fromAddress };
  return { token: kept?.trim() || null, keep: undefined };
}

/** The preview token of this tab, or null (always null on the server). */
export function promotionPreviewToken(): string | null {
  if (typeof window === "undefined") return null;
  if (cached !== undefined) return cached;
  let kept: string | null = null;
  try {
    kept = window.sessionStorage.getItem(STORAGE_KEY);
  } catch {
    kept = null;
  }
  const { token, keep } = resolvePromotionPreview(window.location.search, kept);
  try {
    if (keep === null) window.sessionStorage.removeItem(STORAGE_KEY);
    else if (keep) window.sessionStorage.setItem(STORAGE_KEY, keep);
  } catch {
    // Storage blocked: the preview still works on this page.
  }
  cached = token;
  return token;
}

/** Header for API calls; empty when not previewing. */
export function promotionPreviewHeaders(): Record<string, string> {
  const token = promotionPreviewToken();
  return token ? { [PROMOTION_PREVIEW_HEADER]: token } : {};
}
