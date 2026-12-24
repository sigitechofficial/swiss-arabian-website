/** GET /storefront/customer/store-credit: one balance per market it can be spent in. */
export type StoreCreditAccount = {
  marketCode: string;
  marketName: string;
  currencyCode: string;
  /** The market's own time zone, for the dates. */
  timeZone: string | null;
  balance: string;
  /** Parts of the balance that end, the first to end first. */
  expiring: Array<{ amount: string; expiresAt: string }>;
  /** The latest movements, newest first; below zero when it was used. */
  movements: Array<{ id: string; event: string; amount: string; orderNumber: string | null; createdAt: string }>;
};
