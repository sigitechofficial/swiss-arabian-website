import { buildBrandCode } from "./publicEnv";
import { resolveBrand } from "./registry";

/**
 * Does this deployment's brand leave ".00" off whole amounts (`money.trimWholeAmounts` in
 * `brands/<brand>.ts`)? The default of `@/lib/format/money` when a caller does not choose, so the
 * shared widgets write prices the brand's way. Build-time brand: the server and browser agree.
 */
export function brandTrimsWholeAmounts(): boolean {
  return resolveBrand({ brandCode: buildBrandCode() }).money.trimWholeAmounts;
}
