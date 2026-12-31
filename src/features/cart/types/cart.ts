/** API types for the cart module — mirrors backend Cart response shape. */

import type { PromotionSnapshotV1 } from "@/features/promotions/types/promotions";

/** Market VAT display from the backend (follows the market tax policy the cart was priced with). */
export type StorefrontTaxDisplay = {
  pricesIncludeTax: boolean;
  taxRatePercent: string;
  shippingTaxed: boolean;
  /** The tax label in the language the answer was asked in. */
  taxLabel: string;
  /** The label in every language (`{ en, ar, … }`): read with `nameInLanguage`. */
  taxLabels?: Readonly<Record<string, string>> | null;
  pdpShowsTaxInclusive: boolean;
};

export type CartContext = {
  zoneId: string;
  zoneCode: string;
  legalEntityCode: string;
  salesChannelId?: string | null;
  salesChannelCode?: string | null;
  countryCode?: string | null;
  currencyCode: string;
  languageCode?: string | null;
  taxDisplay?: StorefrontTaxDisplay | null;
};

export type CartSellabilitySummary = {
  isSellable: boolean;
  hasValidPrice: boolean;
  hasAvailableInventory: boolean;
  blockReasons: string[];
};

export type CartValidationIssue = {
  type: string;
  message?: string | null;
  cartItemId?: string | null;
};

export type CartValidation = {
  isValid: boolean;
  errors: CartValidationIssue[];
  warnings: CartValidationIssue[];
};

export type ApiCartImage = {
  url: string;
  altText: string | null;
  sortOrder: number;
  mediaType: string;
};

/** What stops a bag line growing (UAE-G461). */
export type CartLineLimit = "STOCK" | "LINE_LIMIT";

export type ApiCartItem = {
  cartItemId: string;
  productId: string | null;
  variantId: string | null;
  sku: string;
  productName: string | null;
  /** The product page's address; absent from older backends. */
  slug?: string | null;
  variantName: string | null;
  /** The size the product page shows ("EDP - 80ML"); absent from older backends (C52). */
  size?: string | null;
  image?: string | null;
  images?: ApiCartImage[];
  quantity: string;
  /** What the shopper asked for, while the line holds fewer because fewer are left; absent from older backends. */
  askedQuantity?: string | null;
  /**
   * Most units the line can hold: the lower of the stock and the market's per-line limit
   * (UAE-G461). Null: no known limit.
   */
  maxQuantity: number | null;
  /** Which limit `maxQuantity` is: STOCK ("Only 4 available") or LINE_LIMIT ("Up to 9 per order"). */
  maxQuantityLimitedBy: CartLineLimit | null;
  unitPriceEstimate: string | null;
  lineSubtotalEstimate: string | null;
  currencyCode: string | null;
  sellabilitySummary: CartSellabilitySummary;
  warnings: CartValidationIssue[];
};

/**
 * The bag is held by an order waiting for payment (any payment method). The
 * shopper is never shown that order: the bag stays their bag. Checking out or
 * changing it releases the order (server side). Only while a payment is being
 * confirmed (`paymentConfirming`) does the bag say so and stay as it is.
 */
export type CartPendingPayment = {
  orderId: string;
  orderNumber: string;
  totalAmount: string;
  currencyCode: string;
  /** After this the order is released automatically. */
  paymentDueAt: string | null;
  /** A payment took or holds money, or is under review: the bag can't change yet. */
  paymentConfirming?: boolean;
};

export type ApiCartUnavailableItem = ApiCartItem & {
  /** OUT_OF_STOCK or UNAVAILABLE. */
  status: string;
  /** The true reason: OUT_OF_STOCK, NO_LONGER_SOLD, NOT_IN_MARKET or UNAVAILABLE; absent from older backends. */
  reason?: string | null;
};

export type ApiCart = {
  cartId: string;
  status: string;
  /** Set only while status is AWAITING_PAYMENT. */
  pendingPayment?: CartPendingPayment | null;
  context: CartContext;
  items: ApiCartItem[];
  /**
   * Lines held because the item is out of stock or unavailable right now: not
   * in the totals and not ordered. They return to `items` by themselves when the
   * item can be sold again. Absent on older backends.
   */
  unavailableItems?: ApiCartUnavailableItem[];
  itemCount: number;
  totalQuantity: string;
  subtotalEstimate: string;
  discountEstimate: string;
  /** Goods after merchandise discounts (`paidMerchandise`), D83. Absent from older servers. */
  merchandiseNetEstimate?: string | null;
  taxEstimate: string;
  shippingEstimate: string;
  /**
   * What `shippingEstimate` is: the market's standard delivery method priced by checkout's rules
   * (its fee, or 0 when free and why). Null when the market offers no delivery method (delivery
   * is worked out at checkout). Absent on older backends.
   */
  deliveryEstimate?: ApiCartDeliveryEstimate | null;
  totalEstimate: string;
  amountPayable?: string | null;
  /** The market's payable rounding (≤ 0): amountPayable minus the exact amount left to pay. */
  payableRounding?: string | null;
  currency: string;
  promotions?: PromotionSnapshotV1 | null;
  /** Server redemption quote. Display only — never priced in the browser. */
  loyaltyRedemption?: unknown;
  loyaltyApplied?: string | null;
  /** Customer-safe staff purchase DTO. Absent for a normal customer. */
  staffPurchase?: unknown;
  /** @deprecated Prefer `staffPurchase`. Legacy Backend envelope. */
  employeeCheckout?: unknown;
  validation: CartValidation | null;
  updatedAt: string;
  metadata: Record<string, unknown> | null;
};

/** The bag's delivery: the market's standard method, already in the bag's total. */
export type ApiCartDeliveryEstimate = {
  methodCode: string;
  /** What the bag adds for delivery ("0.00" when free). */
  fee: string;
  /** The method's own fee before free delivery; null when it has none. */
  listFee: string | null;
  freeBecause: "PROMOTION" | "METHOD_THRESHOLD" | null;
};
