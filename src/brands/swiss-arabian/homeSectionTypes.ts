import { CMS_HOME_SECTION_TYPES } from "@/features/cms/registry/homeSectionTypes";

/**
 * This brand's home section types (`@brand-ui/home-sections`). Constants only: the build's startup
 * report (instrumentation) reads it without loading any component (which would pull page-only
 * modules such as `next/root-params` into instrumentation and fail the production build).
 */
export const HOME_SECTION_TYPES: readonly string[] = CMS_HOME_SECTION_TYPES;
