import { apiGet } from "@/lib/api/apiClient";
import type { StoreCreditAccount } from "../types/storeCredit";

/** The signed-in shopper's store credit; no accounts when they never had any. */
export async function getMyStoreCredit(): Promise<{ accounts: StoreCreditAccount[] }> {
  return apiGet<{ accounts: StoreCreditAccount[] }>("/storefront/customer/store-credit");
}
