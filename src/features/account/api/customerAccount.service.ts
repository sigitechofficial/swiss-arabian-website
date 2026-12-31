import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from "@/lib/api/apiClient";
import { refusesUnknownField } from "@/lib/api/apiError";

import type {
  AddressDefaultTarget,
  CommunicationPreferences,
  CreateCustomerAddressDto,
  CreateCustomerPhoneDto,
  MarketingChannel,
  MutationAck,
  StorefrontCustomerAddressView,
  StorefrontCustomerPhoneView,
  StorefrontCustomerProfileView,
  UpdateCustomerAddressDto,
  UpdateCustomerPhoneDto,
  UpdateCustomerProfileDto,
} from "../types/customerAccount";

const BASE = "/storefront/customer";

export async function updateCustomerMe(
  dto: UpdateCustomerProfileDto,
): Promise<StorefrontCustomerProfileView> {
  return apiPatch<StorefrontCustomerProfileView>(`${BASE}/me`, dto);
}

export async function listCustomerAddresses(): Promise<
  StorefrontCustomerAddressView[]
> {
  return apiGet<StorefrontCustomerAddressView[]>(`${BASE}/addresses`);
}

export async function createCustomerAddress(
  dto: CreateCustomerAddressDto,
): Promise<StorefrontCustomerAddressView> {
  return apiPost<StorefrontCustomerAddressView>(`${BASE}/addresses`, dto);
}

export async function updateCustomerAddress(
  addressId: string,
  dto: UpdateCustomerAddressDto,
): Promise<StorefrontCustomerAddressView> {
  return apiPatch<StorefrontCustomerAddressView>(
    `${BASE}/addresses/${encodeURIComponent(addressId)}`,
    dto,
  );
}

export async function deleteCustomerAddress(
  addressId: string,
): Promise<MutationAck> {
  return apiDelete<MutationAck>(
    `${BASE}/addresses/${encodeURIComponent(addressId)}`,
  );
}

export async function setDefaultCustomerAddress(
  addressId: string,
  target: AddressDefaultTarget = "both",
): Promise<StorefrontCustomerAddressView> {
  return apiPatch<StorefrontCustomerAddressView>(
    `${BASE}/addresses/${encodeURIComponent(addressId)}/default`,
    { target },
  );
}

export async function listCustomerPhones(): Promise<
  StorefrontCustomerPhoneView[]
> {
  return apiGet<StorefrontCustomerPhoneView[]>(`${BASE}/phones`);
}

export async function createCustomerPhone(
  dto: CreateCustomerPhoneDto,
): Promise<StorefrontCustomerPhoneView> {
  return apiPost<StorefrontCustomerPhoneView>(`${BASE}/phones`, dto);
}

export async function updateCustomerPhone(
  phoneId: string,
  dto: UpdateCustomerPhoneDto,
): Promise<StorefrontCustomerPhoneView> {
  return apiPatch<StorefrontCustomerPhoneView>(
    `${BASE}/phones/${encodeURIComponent(phoneId)}`,
    dto,
  );
}

export async function deleteCustomerPhone(
  phoneId: string,
): Promise<MutationAck> {
  return apiDelete<MutationAck>(
    `${BASE}/phones/${encodeURIComponent(phoneId)}`,
  );
}

export async function setDefaultCustomerPhone(
  phoneId: string,
): Promise<StorefrontCustomerPhoneView> {
  return apiPatch<StorefrontCustomerPhoneView>(
    `${BASE}/phones/${encodeURIComponent(phoneId)}/default`,
  );
}

/** The shopper's marketing choices per channel. */
export async function getCommunicationPreferences(): Promise<CommunicationPreferences> {
  return apiGet<CommunicationPreferences>(`${BASE}/communication-preferences`);
}

/**
 * Turn marketing on one channel on or off (every market of the account). `shownText`: the sentence
 * the shopper agreed to, where the channel has one.
 */
export async function setCommunicationPreference(
  channel: MarketingChannel,
  subscribed: boolean,
  shownText?: string,
): Promise<CommunicationPreferences> {
  return apiPut<CommunicationPreferences>(`${BASE}/communication-preferences`, {
    channel,
    subscribed,
    ...(shownText ? { shownText } : {}),
  });
}

/** A waiting "Notify me" request of the signed-in shopper (D3-4b). */
export type StorefrontStockAlertView = {
  id: string;
  productId: string;
  productName: string;
  slug: string | null;
  sku: string;
  zoneCode: string;
  /** The product's main picture in the alert's market; null when it has none. */
  imageUrl?: string | null;
  createdAt: string;
};

export async function listStockAlerts(): Promise<{ items: StorefrontStockAlertView[] }> {
  return apiGet<{ items: StorefrontStockAlertView[] }>(`${BASE}/stock-alerts`);
}

/** What can still be open on an account: the server's kinds (account-deletion check). */
export type AccountDeletionBlockerKind =
  | "orders"
  | "returns"
  | "refunds"
  | "exchanges"
  | "cancellations"
  | "subscriptions"
  | "employeeLink";

export type AccountDeletionCheck = {
  canDelete: boolean;
  blockers: Array<{ kind: AccountDeletionBlockerKind | string; count: number }>;
  /** Store credit the shopper would lose, one per market; absent on an older server. */
  storeCredit?: AccountDeletionCredit[];
};

/** The market is absent on an older server. */
export type AccountDeletionCredit = { balance: string; currencyCode: string; marketCode?: string; marketName?: string };

/** Whether the signed-in shopper can delete their account now, and what is still open if not. */
export async function getAccountDeletionCheck(): Promise<AccountDeletionCheck> {
  return apiGet<AccountDeletionCheck>(`${BASE}/account-deletion`);
}

/** The server cannot compare the store credit yet, and some was shown: nothing was deleted. */
export class AccountDeletionNotNowError extends Error {}

/**
 * Delete the signed-in shopper's account (irreversible; 409 ACCOUNT_DELETION_BLOCKED while anything is open, 409
 * ACCOUNT_DELETION_CREDIT_CHANGED when there is more store credit than they were shown).
 *
 * What was shown is always sent, also "none": only so the server notices credit that arrived since. A server from before
 * that refuses the field it does not know, before it does anything. Then, and only when no credit was shown, it is asked once
 * more without it; with credit the account is kept, as nobody would close that credit in the books. Every other refusal stands.
 */
export async function deleteMyAccount(shown: AccountDeletionCredit[]): Promise<{ deleted: true; anonymizedAt: string }> {
  const remove = (body: object) => apiPost<{ deleted: true; anonymizedAt: string }>(`${BASE}/account-deletion`, body);
  // That server does not name the market either.
  if (shown.some((credit) => !credit.marketCode)) throw new AccountDeletionNotNowError();
  try {
    return await remove({
      confirm: true,
      storeCreditSeen: shown.map(({ marketCode, currencyCode, balance }) => ({ marketCode, currencyCode, balance })),
    });
  } catch (error) {
    if (!refusesUnknownField(error, "storeCreditSeen")) throw error;
    if (shown.length) throw new AccountDeletionNotNowError();
    return remove({ confirm: true });
  }
}

export async function cancelStockAlert(id: string): Promise<{ cancelled: boolean }> {
  return apiDelete<{ cancelled: boolean }>(`${BASE}/stock-alerts/${encodeURIComponent(id)}`);
}
