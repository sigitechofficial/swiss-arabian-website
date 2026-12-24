import {
  shopperGet,
  shopperPost,
  shopperPatch,
  shopperPut,
  shopperDelete,
} from "@/lib/api/apiClient";
import { storefrontContextQuery } from "@/lib/storefront/context";
import type { ApiCart } from "../types/cart";
import { assertBagUnlocked } from "../utils/bagLock";
import { getStoredCartId } from "../utils/guestToken";
import { reportBagAddition } from "../utils/metaBagEvent";

type CartParamOpts = {
  cartId?: string | null;
};

/**
 * The market context (and cart) of a cart call. Who the shopper is (session or guest token) is
 * added by the API client when the call is sent (`shopper*` calls, UAE-G911), never here.
 */
function buildCartParams(opts: CartParamOpts = {}): URLSearchParams {
  const params = new URLSearchParams(storefrontContextQuery());

  if (opts.cartId) {
    params.set("cartId", opts.cartId);
  }

  return params;
}

/** Same market query as the cart routes; send with a `shopper*` call (src/lib/api/apiClient.ts). */
export function storefrontCartQuery(opts: CartParamOpts = {}): URLSearchParams {
  return buildCartParams(opts);
}

/** The page load's (or sign-in's) question for the bag, until it is answered. */
let bagOpening: Promise<unknown> | null = null;

export function createOrResolveCart(
  opts: { cartId?: string | null } = {},
): Promise<ApiCart> {
  const params = buildCartParams({ cartId: opts.cartId });
  const request = shopperPost<ApiCart>(`/storefront/cart?${params.toString()}`, {});
  bagOpening = request;
  return request;
}

/** Resolves once the bag asked for at page load is in (or could not be had). */
export async function bagOpened(): Promise<void> {
  await bagOpening?.catch(() => undefined);
}

/** Bag reads in flight, by request (QA-123). */
const cartReadsInFlight = new Map<string, Promise<ApiCart>>();

/**
 * The shopper's active bag. Two callers asking for the same bag at the same moment share one request
 * (QA-123: checkout fetched it twice in parallel, each read costing the server ~1.5 s); a read
 * started after the previous one answered is a fresh request, so changes are never missed.
 */
export function getActiveCart(cartId?: string | null): Promise<ApiCart> {
  const params = buildCartParams({ cartId: cartId ?? getStoredCartId() });
  const url = `/storefront/cart?${params.toString()}`;
  const pending = cartReadsInFlight.get(url);
  if (pending) return pending;
  const request = shopperGet<ApiCart>(url).finally(() => cartReadsInFlight.delete(url));
  cartReadsInFlight.set(url, request);
  return request;
}

type AddItemOpts = {
  sku?: string;
  variantId?: string;
  quantity: number;
  cartId?: string | null;
  /** The "Don't miss this" rail it was added from (QA-70): kept on the bag line and the order line. */
  railSource?: "pinned" | "together" | "addon" | null;
};

export async function addCartItems(
  items: Array<{ sku: string; quantity: number }>,
  cartId?: string | null,
): Promise<ApiCart> {
  assertBagUnlocked();
  const params = buildCartParams({ cartId: cartId ?? getStoredCartId() });
  const cart = await shopperPost<ApiCart>(`/storefront/cart/items/batch?${params.toString()}`, {
    items,
  });
  reportBagAddition(cart, items);
  return cart;
}

export async function addCartItem(opts: AddItemOpts): Promise<ApiCart> {
  assertBagUnlocked();
  const params = buildCartParams({ cartId: opts.cartId ?? getStoredCartId() });
  const body: Record<string, unknown> = { quantity: opts.quantity };
  if (opts.sku) {
    body.sku = opts.sku;
  } else if (opts.variantId) {
    body.variantId = opts.variantId;
  }
  if (opts.railSource) body.metadata = { railSource: opts.railSource };
  const cart = await shopperPost<ApiCart>(`/storefront/cart/items?${params.toString()}`, body);
  reportBagAddition(cart, [opts]);
  return cart;
}

type UpdateItemOpts = {
  cartItemId: string;
  quantity: number;
  cartId: string;
};

export async function updateCartItem(opts: UpdateItemOpts): Promise<ApiCart> {
  assertBagUnlocked();
  const params = buildCartParams({ cartId: opts.cartId });
  return shopperPatch<ApiCart>(
    `/storefront/cart/items/${opts.cartItemId}?${params.toString()}`,
    { quantity: opts.quantity },
  );
}

type RemoveItemOpts = {
  cartItemId: string;
  cartId: string;
};

export async function removeCartItem(opts: RemoveItemOpts): Promise<ApiCart> {
  assertBagUnlocked();
  const params = buildCartParams({ cartId: opts.cartId });
  return shopperDelete<ApiCart>(
    `/storefront/cart/items/${opts.cartItemId}?${params.toString()}`,
  );
}

export async function clearCartItems(cartId: string): Promise<ApiCart> {
  assertBagUnlocked();
  const params = buildCartParams({ cartId });
  return shopperDelete<ApiCart>(`/storefront/cart/items?${params.toString()}`);
}

export async function validateCart(cartId: string): Promise<ApiCart> {
  const params = buildCartParams({ cartId });
  return shopperPost<ApiCart>(`/storefront/cart/validate?${params.toString()}`, {
    cartId,
  });
}

export async function applyCartCoupon(
  cartId: string,
  code: string,
): Promise<ApiCart> {
  assertBagUnlocked();
  const params = buildCartParams({ cartId });
  return shopperPost<ApiCart>(
    `/storefront/cart/${encodeURIComponent(cartId)}/coupons?${params.toString()}`,
    { code: code.trim() },
  );
}

export async function removeCartCoupon(
  cartId: string,
  code: string,
): Promise<ApiCart> {
  assertBagUnlocked();
  const params = buildCartParams({ cartId });
  return shopperDelete<ApiCart>(
    `/storefront/cart/${encodeURIComponent(cartId)}/coupons/${encodeURIComponent(code.trim())}?${params.toString()}`,
  );
}

/** Sends the customer's free-gift choice. The cart quote that comes back is authoritative. */
export async function selectCartGift(
  cartId: string,
  sku: string,
  promotionCode?: string | null,
): Promise<ApiCart> {
  assertBagUnlocked();
  const params = buildCartParams({ cartId });
  const body: { sku: string; promotionCode?: string } = { sku: sku.trim() };
  if (promotionCode?.trim()) body.promotionCode = promotionCode.trim();
  return shopperPost<ApiCart>(
    `/storefront/cart/${encodeURIComponent(cartId)}/gifts?${params.toString()}`,
    body,
  );
}

export async function applyCartGiftCard(
  cartId: string,
  code: string,
  amount?: string,
): Promise<ApiCart> {
  assertBagUnlocked();
  const params = buildCartParams({ cartId });
  const body: Record<string, string> = { code: code.trim() };
  if (amount?.trim()) body.amount = amount.trim();
  return shopperPost<ApiCart>(
    `/storefront/cart/${encodeURIComponent(cartId)}/gift-cards?${params.toString()}`,
    body,
  );
}

export async function removeCartGiftCards(cartId: string): Promise<ApiCart> {
  assertBagUnlocked();
  const params = buildCartParams({ cartId });
  return shopperDelete<ApiCart>(
    `/storefront/cart/${encodeURIComponent(cartId)}/gift-cards?${params.toString()}`,
  );
}

/** Sends POINTS only. The server prices the reservation. */
export async function applyCartLoyaltyRedemption(
  cartId: string,
  points: number,
): Promise<ApiCart> {
  assertBagUnlocked();
  const params = buildCartParams({ cartId });
  return shopperPut<ApiCart>(
    `/storefront/cart/${encodeURIComponent(cartId)}/loyalty-redemption?${params.toString()}`,
    // Backend DTO validates points as an integer string (IsString); a JSON
    // number was rejected with "points must be a string" and the shopper only
    // saw "Validation failed".
    { points: String(points) },
  );
}

export async function removeCartLoyaltyRedemption(
  cartId: string,
): Promise<ApiCart> {
  assertBagUnlocked();
  const params = buildCartParams({ cartId });
  return shopperDelete<ApiCart>(
    `/storefront/cart/${encodeURIComponent(cartId)}/loyalty-redemption?${params.toString()}`,
  );
}
