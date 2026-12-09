import type { components } from "@/types/storeApi.generated";

/**
 * A request or answer shape from the backend's OpenAPI document (UAE-G646). Use it instead of a
 * hand-written type: when the backend changes the shape, `npm run openapi:generate` updates it
 * and the compiler shows every call that no longer fits.
 */
export type StoreSchema<Name extends keyof components["schemas"]> = components["schemas"][Name];
