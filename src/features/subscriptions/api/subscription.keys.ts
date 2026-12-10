export const subscriptionKeys = {
  settings: (zoneCode: string, language: string) => ["subscriptions", "settings", zoneCode, language] as const,
  plans: (zoneCode: string) => ["subscriptions", "plans", zoneCode] as const,
  plan: (planCode: string, zoneCode: string) =>
    ["subscriptions", "plan", planCode, zoneCode] as const,
  products: (planCode: string, zoneCode: string, audience = "") =>
    ["subscriptions", "products", planCode, zoneCode, audience] as const,
  consent: (zoneCode: string, brandCode = "", kind = "REGISTRATION", planCode = "") =>
    ["subscriptions", "consent", brandCode, zoneCode, kind, planCode] as const,
  mine: (zoneCode: string) => ["subscriptions", "mine", zoneCode] as const,
  /** The list with the customer's clock (under `mine`, so invalidating `mine` refreshes it too). */
  mineView: (zoneCode: string) => ["subscriptions", "mine", zoneCode, "view"] as const,
  /** Subscriber status and benefits (under `mine`: a change to a subscription refreshes it). */
  benefits: (zoneCode: string) => ["subscriptions", "mine", zoneCode, "benefits"] as const,
  /** Launches open to the subscriber early (under `mine`: a change to a subscription refreshes it). */
  earlyAccess: (zoneCode: string, language: string) => ["subscriptions", "mine", zoneCode, "early-access", language] as const,
  earlyAccessProduct: (slug: string, zoneCode: string, language: string) =>
    ["subscriptions", "mine", zoneCode, "early-access", language, "product", slug] as const,
  detail: (id: string, zoneCode: string) => ["subscriptions", "detail", id, zoneCode] as const,
  queue: (id: string, zoneCode: string) => ["subscriptions", "queue", id, zoneCode] as const,
  /** The saved addresses this subscription can deliver to (the market's country). */
  addresses: (id: string, zoneCode: string) => ["subscriptions", "addresses", id, zoneCode] as const,
  /** The agreement a replacement card is authorised under (the customer's own). */
  cardAgreement: (id: string, zoneCode: string) => ["subscriptions", "detail", id, zoneCode, "card-agreement"] as const,
  instruments: (zoneCode: string) => ["subscriptions", "instruments", zoneCode] as const,
  deliveryMethods: (zoneCode: string, countryCode: string) =>
    ["subscriptions", "delivery-methods", zoneCode, countryCode] as const,
};
