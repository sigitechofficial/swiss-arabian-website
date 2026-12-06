/**
 * In stock, as the backend decided it for the market (inventorySummary.hasAvailableInventory,
 * UAE-G453). The website never works it out from availableQty: the backend's rule also knows
 * holds, warehouses and the market's oversell setting.
 */
export function readInStock(
  summary: { hasAvailableInventory?: boolean | null } | null | undefined,
): boolean {
  return summary?.hasAvailableInventory === true;
}
