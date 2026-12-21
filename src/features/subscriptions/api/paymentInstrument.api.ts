import { apiDelete, apiGet } from "@/lib/api/apiClient";
import { ApiClientError, CLIENT_ERROR_CODES } from "@/lib/api/apiError";

export type PaymentInstrumentSummary = {
  id: string;
  status: string;
  providerCode: string;
  cardBrand: string | null;
  /** UAE-G1230: the scheme's name from the backend's card catalogue (missing from an older backend). */
  cardBrandName?: string | null;
  last4: string | null;
  expiryMonth: number | null;
  expiryYear: number | null;
  isDefault: boolean;
  createdAt: string;
};

/** Body of a card setup (saving a card for recurring use under the published consent). */
export type SetupSessionBody = {
  zoneCode: string;
  recurringUseAccepted: true;
  consentTextVersion: string;
  /** Hash of the card authorisation exactly as shown. */
  consentTextHash: string;
};

export async function listPaymentInstruments(zoneCode: string): Promise<PaymentInstrumentSummary[]> {
  const data = await apiGet<{ items: PaymentInstrumentSummary[] }>(
    `/storefront/payment-instruments?zoneCode=${encodeURIComponent(zoneCode)}`,
  );
  if (!data || !Array.isArray(data.items)) {
    throw new ApiClientError(200, { code: CLIENT_ERROR_CODES.unexpectedResponse });
  }
  return data.items;
}

/**
 * Remove a saved card. Refused with `PAYMENT_INSTRUMENT_IN_USE`
 * (`data.subscriptionIds`) while a subscription still charges it.
 */
export async function removePaymentInstrument(id: string, zoneCode: string): Promise<unknown> {
  return apiDelete<unknown>(
    `/storefront/payment-instruments/${encodeURIComponent(id)}?zoneCode=${encodeURIComponent(zoneCode)}`,
  );
}
