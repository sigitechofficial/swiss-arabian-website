import { apiGet, apiPost } from "@/lib/api/apiClient";
import type {
  AfterSalesEligibility,
  AfterSalesKind,
  AfterSalesOptions,
  ExchangeEstimate,
  ExchangeEstimateDto,
  ExchangeOptions,
  CreateExchangeDto,
  CreateReturnDto,
  ExchangeDifferencePaymentResult,
  GuestProofDto,
  ReturnEstimate,
  ReturnEstimateDto,
  ReturnsPolicySummary,
  StorefrontExchangeDetailView,
  StorefrontExchangeListView,
  StorefrontReturnDetailView,
  StorefrontReturnListView,
} from "../types/afterSales";
import type { TrackingProof } from "@/features/tracking/api/orderTracking.service";

export const AFTER_SALES_PAGE_SIZE = 20;

export async function listCustomerReturns(opts: {
  status?: string | null;
  orderId?: string | null;
  limit?: number;
  offset?: number;
} = {}): Promise<StorefrontReturnListView> {
  const params = new URLSearchParams();
  params.set("limit", String(opts.limit ?? AFTER_SALES_PAGE_SIZE));
  params.set("offset", String(opts.offset ?? 0));
  if (opts.status?.trim()) params.set("status", opts.status.trim());
  if (opts.orderId?.trim()) params.set("orderId", opts.orderId.trim());
  return apiGet<StorefrontReturnListView>(
    `/storefront/customer/returns?${params.toString()}`,
  );
}

export async function createCustomerReturn(
  orderId: string,
  dto: CreateReturnDto,
): Promise<StorefrontReturnDetailView> {
  return apiPost<StorefrontReturnDetailView>(
    `/storefront/customer/orders/${encodeURIComponent(orderId)}/returns`,
    dto,
  );
}

export async function listCustomerExchanges(opts: {
  status?: string | null;
  orderId?: string | null;
  limit?: number;
  offset?: number;
} = {}): Promise<StorefrontExchangeListView> {
  const params = new URLSearchParams();
  params.set("limit", String(opts.limit ?? AFTER_SALES_PAGE_SIZE));
  params.set("offset", String(opts.offset ?? 0));
  if (opts.status?.trim()) params.set("status", opts.status.trim());
  if (opts.orderId?.trim()) params.set("orderId", opts.orderId.trim());
  return apiGet<StorefrontExchangeListView>(
    `/storefront/customer/exchanges?${params.toString()}`,
  );
}

export async function createCustomerExchange(
  orderId: string,
  dto: CreateExchangeDto,
): Promise<StorefrontExchangeDetailView> {
  return apiPost<StorefrontExchangeDetailView>(
    `/storefront/customer/orders/${encodeURIComponent(orderId)}/exchanges`,
    dto,
  );
}

/** Which of return / exchange the signed-in customer may request for this order. */
export async function getCustomerAfterSalesOptions(
  orderId: string,
): Promise<AfterSalesOptions> {
  return apiGet<AfterSalesOptions>(
    `/storefront/customer/orders/${encodeURIComponent(orderId)}/after-sales-options`,
  );
}

/** A guest's proof as query parameters (the email link, checkout contact or access token). */
function guestQuery(proof: TrackingProof): string {
  return new URLSearchParams(proof as Record<string, string>).toString();
}

export async function listGuestReturns(
  orderNumber: string,
  proof: TrackingProof,
): Promise<StorefrontReturnListView> {
  return apiGet<StorefrontReturnListView>(
    `/storefront/returns/order/${encodeURIComponent(orderNumber)}?${guestQuery(proof)}`,
    { skipAuth: true },
  );
}

/**
 * Same for the order-tracking page. Sent with the customer's session when there is one,
 * so a signed-in owner counts as signed in (matters when a market allows signed-in only).
 */
export async function getGuestAfterSalesOptions(
  orderNumber: string,
  proof: TrackingProof,
): Promise<AfterSalesOptions> {
  return apiGet<AfterSalesOptions>(
    `/storefront/returns/order/${encodeURIComponent(orderNumber)}/options?${guestQuery(proof)}`,
  );
}

export async function createGuestReturn(
  orderNumber: string,
  dto: CreateReturnDto & GuestProofDto,
): Promise<StorefrontReturnDetailView> {
  return apiPost<StorefrontReturnDetailView>(
    `/storefront/returns/order/${encodeURIComponent(orderNumber)}`,
    dto,
    { skipAuth: true },
  );
}

export async function listGuestExchanges(
  orderNumber: string,
  proof: TrackingProof,
): Promise<StorefrontExchangeListView> {
  return apiGet<StorefrontExchangeListView>(
    `/storefront/exchanges/order/${encodeURIComponent(orderNumber)}?${guestQuery(proof)}`,
    { skipAuth: true },
  );
}

export async function createGuestExchange(
  orderNumber: string,
  dto: CreateExchangeDto & GuestProofDto,
): Promise<StorefrontExchangeDetailView> {
  return apiPost<StorefrontExchangeDetailView>(
    `/storefront/exchanges/order/${encodeURIComponent(orderNumber)}`,
    dto,
    { skipAuth: true },
  );
}

export type DifferencePaymentDto = {
  /** Where the payment page sends the shopper back (same origin as the shop). */
  returnUrl?: string;
  cancelUrl?: string;
};

/**
 * Open (or reuse) the hosted payment page for an exchange price difference.
 * Only for `money.action` PAY_DIFFERENCE / AWAITING_PAYMENT. The amount is the
 * backend's — never sent from here.
 */
export async function requestCustomerDifferencePayment(
  exchangeRequestId: string,
  dto: DifferencePaymentDto = {},
): Promise<ExchangeDifferencePaymentResult> {
  return apiPost<ExchangeDifferencePaymentResult>(
    `/storefront/customer/exchanges/${encodeURIComponent(exchangeRequestId)}/difference-payment`,
    dto,
  );
}

/** Has the difference been paid? The backend asks the payment provider. */
export async function syncCustomerDifferencePayment(
  exchangeRequestId: string,
): Promise<ExchangeDifferencePaymentResult> {
  return apiPost<ExchangeDifferencePaymentResult>(
    `/storefront/customer/exchanges/${encodeURIComponent(exchangeRequestId)}/sync-difference-payment`,
    {},
  );
}

export async function requestGuestDifferencePayment(
  orderNumber: string,
  exchangeRequestId: string,
  dto: DifferencePaymentDto & GuestProofDto,
): Promise<ExchangeDifferencePaymentResult> {
  return apiPost<ExchangeDifferencePaymentResult>(
    `/storefront/exchanges/order/${encodeURIComponent(orderNumber)}/${encodeURIComponent(exchangeRequestId)}/difference-payment`,
    dto,
    { skipAuth: true },
  );
}

export async function syncGuestDifferencePayment(
  orderNumber: string,
  exchangeRequestId: string,
  proof: TrackingProof,
): Promise<ExchangeDifferencePaymentResult> {
  return apiPost<ExchangeDifferencePaymentResult>(
    `/storefront/exchanges/order/${encodeURIComponent(orderNumber)}/${encodeURIComponent(exchangeRequestId)}/sync-difference-payment`,
    { ...proof },
    { skipAuth: true },
  );
}

/** Refund estimate for the lines + reason picked on the return form (nothing is saved). */
export async function estimateCustomerReturn(
  orderId: string,
  dto: ReturnEstimateDto,
): Promise<ReturnEstimate> {
  return apiPost<ReturnEstimate>(
    `/storefront/customer/orders/${encodeURIComponent(orderId)}/returns/estimate`,
    dto,
  );
}

/** Same for a guest order (proof as when creating the return). */
export async function estimateGuestReturn(
  orderNumber: string,
  dto: ReturnEstimateDto & GuestProofDto,
): Promise<ReturnEstimate> {
  return apiPost<ReturnEstimate>(
    `/storefront/returns/order/${encodeURIComponent(orderNumber)}/estimate`,
    dto,
    { skipAuth: true },
  );
}

/** The return terms frozen on the customer's order when it was placed. */
export async function getCustomerOrderReturnsPolicy(
  orderId: string,
): Promise<ReturnsPolicySummary> {
  return apiGet<ReturnsPolicySummary>(
    `/storefront/customer/orders/${encodeURIComponent(orderId)}/returns/policy`,
  );
}

export async function getGuestOrderReturnsPolicy(
  orderNumber: string,
  proof: TrackingProof,
): Promise<ReturnsPolicySummary> {
  return apiGet<ReturnsPolicySummary>(
    `/storefront/returns/order/${encodeURIComponent(orderNumber)}/policy?${guestQuery(proof)}`,
    { skipAuth: true },
  );
}

/** A market's return terms today (for a returns policy page). */
export async function getMarketReturnsPolicy(
  zoneCode: string,
): Promise<ReturnsPolicySummary> {
  return apiGet<ReturnsPolicySummary>(
    `/storefront/returns/policy/${encodeURIComponent(zoneCode)}`,
    { skipAuth: true },
  );
}

/** Per-line quantities still free for a return or an exchange (with names and pictures). */
export async function getCustomerEligibility(
  orderId: string,
  kind: AfterSalesKind,
): Promise<AfterSalesEligibility> {
  return apiGet<AfterSalesEligibility>(
    `/storefront/customer/orders/${encodeURIComponent(orderId)}/${kind === "return" ? "returns" : "exchanges"}/eligibility`,
  );
}

export async function getGuestEligibility(
  orderNumber: string,
  proof: TrackingProof,
  kind: AfterSalesKind,
): Promise<AfterSalesEligibility> {
  return apiGet<AfterSalesEligibility>(
    `/storefront/${kind === "return" ? "returns" : "exchanges"}/order/${encodeURIComponent(orderNumber)}/eligibility?${guestQuery(proof)}`,
  );
}

function localeQuery(locale: string | null): string {
  return locale ? `locale=${encodeURIComponent(locale)}` : "";
}

/** What each item can be exchanged for: the same item, or another size of it. */
export async function getCustomerExchangeOptions(
  orderId: string,
  locale: string | null,
): Promise<ExchangeOptions> {
  return apiGet<ExchangeOptions>(
    `/storefront/customer/orders/${encodeURIComponent(orderId)}/exchanges/options?${localeQuery(locale)}`,
  );
}

export async function getGuestExchangeOptions(
  orderNumber: string,
  proof: TrackingProof,
  locale: string | null,
): Promise<ExchangeOptions> {
  const query = [guestQuery(proof), localeQuery(locale)].filter(Boolean).join("&");
  return apiGet<ExchangeOptions>(
    `/storefront/exchanges/order/${encodeURIComponent(orderNumber)}/options?${query}`,
  );
}

export async function estimateCustomerExchange(
  orderId: string,
  dto: ExchangeEstimateDto,
): Promise<ExchangeEstimate> {
  return apiPost<ExchangeEstimate>(
    `/storefront/customer/orders/${encodeURIComponent(orderId)}/exchanges/estimate`,
    dto,
  );
}

export async function estimateGuestExchange(
  orderNumber: string,
  dto: ExchangeEstimateDto & GuestProofDto,
): Promise<ExchangeEstimate> {
  return apiPost<ExchangeEstimate>(
    `/storefront/exchanges/order/${encodeURIComponent(orderNumber)}/estimate`,
    dto,
  );
}

/**
 * Cancel an own request (while it says `canCancel`). A guest sends the order's proof, as for
 * creating one.
 */
export async function cancelAfterSalesRequest(request: {
  kind: "return" | "exchange";
  id: string;
  guest?: { orderNumber: string; proof: TrackingProof };
}): Promise<StorefrontReturnDetailView | StorefrontExchangeDetailView> {
  const id = encodeURIComponent(request.id);
  if (!request.guest) {
    return apiPost(`/storefront/customer/${request.kind}s/${id}/cancel`, {});
  }
  return apiPost(
    `/storefront/${request.kind}s/order/${encodeURIComponent(request.guest.orderNumber)}/${id}/cancel`,
    { ...request.guest.proof },
    { skipAuth: true },
  );
}

/** Decision 1: what the backend answers after photos are added. */
export type AfterSalesPhotosResult = { photos: Array<{ id: string; createdAt: string }>; maxPhotos: number };

function photoForm(files: File[]): FormData {
  const form = new FormData();
  for (const file of files) form.append("photos", file, file.name);
  return form;
}

/** Photos for a signed-in customer's own return or exchange (damaged, faulty or wrong item). */
export async function addCustomerPhotos(
  kind: "return" | "exchange",
  requestId: string,
  files: File[],
): Promise<AfterSalesPhotosResult> {
  return apiPost<AfterSalesPhotosResult>(
    `/storefront/customer/${kind === "return" ? "returns" : "exchanges"}/${encodeURIComponent(requestId)}/photos`,
    photoForm(files),
  );
}

/** Same for a guest order: the proof goes as query parameters (the body is the photos). */
export async function addGuestPhotos(
  kind: "return" | "exchange",
  orderNumber: string,
  requestId: string,
  proof: TrackingProof,
  files: File[],
): Promise<AfterSalesPhotosResult> {
  return apiPost<AfterSalesPhotosResult>(
    `/storefront/${kind === "return" ? "returns" : "exchanges"}/order/${encodeURIComponent(orderNumber)}/${encodeURIComponent(requestId)}/photos?${guestQuery(proof)}`,
    photoForm(files),
    { skipAuth: true },
  );
}
