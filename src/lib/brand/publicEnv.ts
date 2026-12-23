import type { BrandPublicEnv } from "./types";

/**
 * The build's brand code. Next.js only inlines NEXT_PUBLIC_* written as static
 * property paths, so it is spelled out. Environment settings are not build
 * settings (src/lib/config/runtime.ts).
 */
export function readProcessPublicEnv(): BrandPublicEnv {
  return {
    NEXT_PUBLIC_STOREFRONT_BRAND_CODE: process.env.NEXT_PUBLIC_STOREFRONT_BRAND_CODE,
  };
}

/** Trimmed value without trailing slashes; "" when unset. */
export function envValue(raw: BrandPublicEnv, key: keyof BrandPublicEnv): string {
  return (raw[key] ?? "").trim().replace(/\/+$/, "");
}

/** This build's brand code ("" when unset: the default brand is used). */
export function buildBrandCode(): string {
  return envValue(readProcessPublicEnv(), "NEXT_PUBLIC_STOREFRONT_BRAND_CODE").toUpperCase();
}
