/**
 * The return promise a product page makes, for both brands (D128 / D133, brand hard-coding audit
 * H14 / S4): from the market's after-sales policy (Admin → After-sales), the same data the product
 * page's search-engine data (`merchantReturnPolicy`) and the return-terms page read. Before this,
 * Swiss Arabian's page said "free returns within 30 days" from fixed copy while its own structured
 * data said 14 days, and Sapil made no return promise at all.
 */
export type ReturnPolicyFacts = {
  returnsEnabled: boolean;
  returnWindowDays: number;
  items: ReadonlyArray<{ key: string; variant: string; values: Record<string, string | number> }>;
};

export type ReturnPromise = {
  /** The return window in days, as the policy states it. */
  days: number;
  /** The shopper pays nothing to send it back (the policy's return shipping is FREE). */
  free: boolean;
};

/** Null when the market takes no returns, or the policy is unknown or has no window (nothing is guessed). */
export function returnPromise(policy: ReturnPolicyFacts | null | undefined): ReturnPromise | null {
  if (!policy || !policy.returnsEnabled) return null;
  const days = Number(policy.returnWindowDays);
  if (!Number.isFinite(days) || days <= 0) return null;
  const shippingFee = policy.items.find((item) => item.key === "RETURN_SHIPPING_FEE");
  return { days, free: shippingFee?.variant === "FREE" };
}
