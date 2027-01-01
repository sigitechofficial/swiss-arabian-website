import type {
  ExchangeEstimate,
  ReturnEstimate,
} from "@/features/afterSales/types/afterSales";

/** A product the assistant suggests. Same fields the shop's own product cards use. */
export type AssistantCard = {
  /** The product's second photo, shown on hover as on the shop's own cards. */
  hoverImage?: string;
  productId: string;
  slug: string | null;
  name: string;
  image: string | null;
  shortDescription: string | null;
  priceSummary: {
    price: number | string | null;
    compareAtPrice?: number | string | null;
    /** The server's markdown (UAE-G450): `{ compareAtPrice, percentOff }`. */
    markdown?: unknown;
    currencyCode?: string | null;
    hasValidPrice?: boolean;
  } | null;
  /** False: shown by the shop but cannot be ordered now. The card offers "Notify me" instead of Add. */
  available?: boolean;
  /** The sizes to choose from when adding (each its own product). Absent: one size. First = this card. */
  sizes?: AssistantCardSize[];
  /**
   * The live offer the shop shows on this product, in the shop's own words with its condition or
   * code ("Buy 3, 15% off"), only one the shopper can use. `percent`: the percentage it names.
   */
  offer?: {
    badge: string;
    percent?: number | null;
    title: string;
    path: string | null;
  };
  /** "Only 3 left": the market's exact stock when it is low (the shop's own rule, UAE-G103). */
  fewLeft?: number;
  /**
   * The shop card's own fields, under the shop's names, so the chat card draws its lines with the
   * shop card's code (`CardScent`, `CardFactsLine`): the format label ("EDP - For Him - 100ML"), who it
   * is for, the main fragrance families and the star rating. Absent when the catalogue has none.
   */
  formatLabel?: string;
  targetGender?: "MEN" | "WOMEN" | "UNISEX";
  fragranceFamilyCodes?: string[];
  rating?: { average: number; count: number };
};

/** One size of a product on a card. */
export type AssistantCardSize = {
  productId: string;
  slug: string;
  /** As the shop writes it ("CPO - 25ML"). */
  label: string;
  priceSummary: AssistantCard["priceSummary"];
  available?: boolean;
};

/**
 * Something the shopper can confirm with a tap. The assistant only proposes: adding to the bag runs
 * through the shop's normal cart in this browser, and the hand-off creates a support ticket.
 */
export type AssistantAction =
  | {
      type: "ADD_TO_BAG";
      productId: string;
      slug: string | null;
      name: string;
      confirmLabel: string;
      cancelLabel: string;
    }
  | { type: "HANDOFF"; label: string }
  /** A guest asked to return or exchange: opens the order check (order number and email code). */
  | { type: "GUEST_RETURN"; label: string }
  /** A button to one of the shop's own pages (the full policy). The path is checked again before it is drawn. */
  | { type: "OPEN_PAGE"; label: string; path: string }
  /** Show the shopper's bag in the chat, from this browser's cart. */
  | { type: "SHOW_BAG" };

/** Whether a return (or an exchange) can be asked for one order, and if not, why. */
export type AssistantAfterSalesOption = {
  allowed: boolean;
  /** The reason code when it cannot (RETURN_WINDOW_CLOSED, AFTER_SALES_NOT_DELIVERED_YET, …). */
  code: string | null;
  /** The last day to ask (ISO date and time), when there is one. */
  eligibleUntil: string | null;
  /** The backend's English sentence: shown only for a code the website has no wording for. */
  message: string | null;
};

/** One of the signed-in customer's own orders in this market. */
export type AssistantAfterSalesOrder = {
  /** The customer's own order id: opens their own order page. */
  orderId: string;
  orderNumber: string;
  /** The number to show: the Shopify name ("#SA42421") for an imported order (UAE-G362). */
  displayNumber: string;
  placedAt: string;
  itemCount: number;
  /** The order's state in the chat's language ("Delivered"). */
  statusLabel: string;
  /** The courier's tracking page for the latest shipment, as the account's order list links it. */
  trackingUrl?: string | null;
  returns: AssistantAfterSalesOption;
  exchanges: AssistantAfterSalesOption;
  /** What the customer may start from this card in the chat (what the order allows and the market has on). */
  chat?: { return: boolean; exchange: boolean };
};

/** One of the customer's own return or exchange requests in this market. */
export type AssistantAfterSalesRequest = {
  kind: "RETURN" | "EXCHANGE";
  id: string;
  /** The return or exchange number the customer sees in their email. */
  number: string;
  /** The order's number as the customer knows it (the Shopify name for an imported order). */
  orderNumber: string | null;
  orderId: string | null;
  status: string;
  /** One sentence in the chat's language about where the request is now. */
  statusMessage: string;
  createdAt: string;
  unitCount: number;
};

/** The customer's own orders or requests, drawn as cards under the reply. Data only. */
export type AssistantAfterSalesView =
  | { kind: "ORDERS"; orders: AssistantAfterSalesOrder[] }
  | { kind: "REQUESTS"; requests: AssistantAfterSalesRequest[] };

/** One product of a comparison: the catalogue's own facts (the labels are the website's). */
export type AssistantComparedProduct = {
  productId: string;
  name: string;
  price: number | null;
  currency: string | null;
  size: string | null;
  inStock: boolean | null;
  topNotes: string | null;
  heartNotes: string | null;
  baseNotes: string | null;
  family: string | null;
  /** The shop's short description (what a set holds). */
  about?: string | null;
  /** The live offer on it ("30% off"). */
  offerBadge?: string | null;
  /** The price with that offer's percentage taken off. */
  salePrice?: number | null;
  perfumer?: string | null;
  /** Every size with its price ("50 ml: AED 238"). */
  sizes?: string[];
  /** What 100 ml costs, already worded. */
  per100?: string | null;
  /** Who and when it suits ("Unisex · Evening"). */
  bestFor?: string | null;
};

/** Two products side by side, drawn under their two cards. */
export type AssistantComparison = {
  products: [AssistantComparedProduct, AssistantComparedProduct];
  /** What stands out, as sentences in the chat's language (the cheaper one, what is out of stock). */
  verdict?: string[];
};

/** One live offer, drawn as a card under the answer: the shop's own wording of it. */
export type AssistantOfferCard = {
  campaignCode: string;
  title: string;
  benefit: string;
  qualify: string;
  /** A code must be entered at checkout. */
  needsCode: boolean;
  /** The code, only when the shop shows it to shoppers. */
  code: string | null;
  /** A guest must sign in to use it. */
  signInToUse: boolean;
  /** The offer's last day, already written in the chat's language ("7 December"). */
  endsOn: string | null;
  /** The offer's page on this shop. */
  path: string | null;
};

export type AssistantReply = {
  intent: string;
  text: string;
  cards: AssistantCard[];
  /** Live offers, drawn as cards (an offers question). */
  offers?: AssistantOfferCard[];
  /** Two products side by side; the text is then only the introduction. */
  comparison?: AssistantComparison;
  /** Only for a signed-in customer: their own orders or requests. */
  afterSales?: AssistantAfterSalesView;
  quickReplies: string[];
  /** A person at customer care should follow up. */
  handoff: boolean;
  actions?: AssistantAction[];
  /** A shop page that lists every product of the group the cards come from. */
  seeAllHref?: string;
};

export type AssistantChatResponse = {
  /** A guest's chat is saved too (under a chat key kept in their browser). */
  conversationId: string | null;
  /** Only the first time a guest chats: the chat key to keep in this browser. */
  guestId?: string;
  /** The language of the reply: "en", "ar", "ur", "fr", or another language code when it was translated. */
  lang: string;
  reply: AssistantReply;
};

/** What a signed-in customer sees when they open the chat again. */
export type AssistantHistory = {
  signedIn: boolean;
  conversationId: string | null;
  /** `cards`: the products shown with an earlier answer, re-read by the server (today's price). */
  messages: Array<{
    role: "user" | "assistant";
    text: string;
    at: string;
    cards?: AssistantCard[];
    comparison?: AssistantComparison;
    /** The offers shown with an earlier answer, re-read by the server (only those still live). */
    offers?: AssistantOfferCard[];
  }>;
  /** Whether this chat is saved (a customer's, or a guest's under their chat key). */
  saved?: boolean;
  /** How many days a guest's chat is kept (the admin sets it). */
  retentionDays?: number;
  /** The language of the chat's latest answer ("en", "ar", "ur", "fr"); the window's wording follows it. */
  lang?: string;
};

/** One bubble in the chat window. */
export type AssistantBubble = {
  id: string;
  /** The greeting: its suggestions are drawn as tiles. */
  welcome?: boolean;
  role: "user" | "assistant";
  text: string;
  cards?: AssistantCard[];
  /** Two products side by side, under their cards. */
  comparison?: AssistantComparison;
  afterSales?: AssistantAfterSalesView;
  /** Live offers, as cards. */
  offers?: AssistantOfferCard[];
  seeAllHref?: string;
  quickReplies?: string[];
  actions?: AssistantAction[];
  /** The shopper has answered the actions of this bubble (confirmed, cancelled or sent). */
  actionsDone?: boolean;
  /** Shown in an error colour, for failures the shopper can retry. */
  isError?: boolean;
  /** Something was just added to the bag: show "View bag" and "Checkout" under this bubble. */
  bagLinks?: boolean;
  /** A message that could not be sent or answered: one tap sends it again. */
  retry?: { text: string; tapped: boolean };
  /** This product cannot be ordered now: the bubble holds the "email me when it's available" form. */
  stockAlertFor?: AssistantCard;
  /** The answer is still on its way: its text is being written (the products are held back until it is). */
  drafting?: boolean;
  /**
   * Answered in this visit: its products, buttons and tables appear once its text has been written out,
   * so the shopper reads the answer first and the products follow under it, like a person typing.
   */
  live?: boolean;
  /** Asks a signed-in customer once whether the chat may remember their taste. */
  memoryAsk?: boolean;
};

/** Where a return the customer works through in the chat stands. The server holds it; this is what to draw. */
export type AssistantFlowStep =
  | "PICK_ORDER"
  | "PICK_ITEMS"
  | "PICK_REPLACEMENT"
  | "PICK_REASON"
  | "REVIEW"
  | "DONE";
export type AssistantFlowStatus =
  | "OPEN"
  | "REVIEWING"
  | "SENDING"
  | "CONFIRMED"
  | "CANCELLED"
  | "EXPIRED"
  | "REFUSED";

export type AssistantFlowOrderChoice = {
  orderId: string;
  orderNumber: string;
  /** The number to show (the Shopify name for an imported order, UAE-G362). */
  displayNumber: string;
  placedAt: string;
  itemCount: number;
  /** The order's state in the chat's language ("Delivered"). */
  statusLabel: string;
  eligibleUntil: string | null;
};

export type AssistantFlowLineChoice = {
  orderLineId: string;
  productName: string | null;
  variantName: string | null;
  imageUrl: string | null;
  isGift: boolean;
  returnableQty: number;
  /** Why this line cannot be returned (the website's own code), or null. */
  blockedReason: string | null;
  selectedQty: number;
};

/** What one unit of a replacement adds or gives back (always positive; the direction says who pays). */
export type AssistantFlowUnitDifference = {
  direction: "EVEN" | "CUSTOMER_OWES" | "REFUND_DUE";
  amount: string;
};

/** One thing an item can be swapped for. The server never offers one that is out of stock or has no price. */
export type AssistantFlowReplacementOption = {
  sku: string;
  productName: string | null;
  variantName: string | null;
  imageUrl: string | null;
  sameItem: boolean;
  unitDifference: AssistantFlowUnitDifference;
};

export type AssistantFlowReplacementLine = {
  orderLineId: string;
  productName: string | null;
  variantName: string | null;
  quantity: number;
  currencyCode: string;
  sameItemOnly: boolean;
  options: AssistantFlowReplacementOption[];
  /** How many replacements exist but are left out (sold out, no price today). */
  unavailableCount: number;
  selectedSku: string | null;
};

export type AssistantFlowExchangeReview = {
  /** The website's own difference estimate (same math as the approval). */
  estimate: ExchangeEstimate;
  lines: Array<{
    orderLineId: string;
    productName: string | null;
    variantName: string | null;
    quantity: number;
    replacement: AssistantFlowReplacementOption;
  }>;
};

export type AssistantFlowReview = {
  orderNumber: string | null;
  currencyCode: string;
  eligibleUntil: string | null;
  withinPolicyWindow: boolean;
  lines: Array<{
    orderLineId: string;
    productName: string | null;
    variantName: string | null;
    quantity: number;
  }>;
  reasonCode: string;
  reasonDetail: string | null;
  /** The same refund estimate the return form shows. */
  /** Returns: the refund estimate the return form shows. */
  estimate?: ReturnEstimate;
  /** Exchanges: what each item is swapped for and who pays what. */
  exchange?: AssistantFlowExchangeReview;
  blocked: "GIFT_REQUIRED" | "OUT_OF_STOCK" | null;
  reviewToken: string;
  /** The amounts or choices changed since the customer last saw them: they must look again. */
  changed: boolean;
};

export type AssistantFlowView = {
  flowId: string | null;
  kind: "RETURN" | "EXCHANGE";
  status: AssistantFlowStatus;
  step: AssistantFlowStep;
  expiresAt: string;
  orders?: AssistantFlowOrderChoice[];
  lines?: AssistantFlowLineChoice[];
  replacementLines?: AssistantFlowReplacementLine[];
  reasons?: string[];
  reasonCode?: string | null;
  reasonDetail?: string | null;
  review?: AssistantFlowReview;
  result?: { requestNumber: string; status: string; statusMessage: string };
  refusal?: { code: string };
  /** A guest's request: the order was proved by number and code; there is no order list and no way back to one. */
  guest?: boolean;
};

export type AssistantFlowAction =
  | { type: "PICK_ORDER"; orderId: string }
  | {
      type: "PICK_ITEMS";
      items: Array<{ orderLineId: string; quantity: number }>;
    }
  | {
      type: "PICK_REPLACEMENT";
      replacements: Array<{ orderLineId: string; sku: string }>;
    }
  | { type: "PICK_REASON"; reasonCode: string; detail?: string }
  | { type: "BACK" };
