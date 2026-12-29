/** Sapil's client-safe UI: every name of the client contract, by name (checked by ../contract.check.ts). */

// --- shell (StorefrontShell, error and 404 chrome) ---
export { SapilStorefrontShellClient as StorefrontShell } from "./components/shell/SapilStorefrontShellClient";
export { SapilCrashFallback as CrashFallback, SapilNotFoundView as NotFoundView } from "./components/states/SapilErrorViews";

// --- shopping assistant ---
// The chat's text uses the page font, the Sapil font kit (Poppins, Almarai for Arabic), so no other
// family (the shared assistant's Outfit) is ever loaded on Sapil (owner 2026-12-29).
export const assistantFontStyle = { "--font-assistant": "var(--font-site)" } as const;
