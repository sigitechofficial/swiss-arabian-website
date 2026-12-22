const MESSAGE_TYPE = "sa-payment-return-failed";

/** The gateway's own return query says the payment did not go through (a pending one is not a failure). */
export function paymentReturnFailed(search: string): boolean {
  const query = new URLSearchParams(search);
  const is = (name: string, ...values: string[]) => values.includes((query.get(name) ?? "").toLowerCase());
  return is("success", "false", "0") && !is("pending", "true", "1");
}

export function isFailedPaymentReturnMessage(data: unknown): boolean {
  return typeof data === "object" && data !== null && (data as { type?: unknown }).type === MESSAGE_TYPE;
}

/**
 * Runs in the page's head, on every page: a page of ours opened inside checkout's payment window by
 * the gateway tells that window the payment failed. The gateway chooses which of our addresses it
 * returns to, so the window may be on another one and cannot read this page. Any window may hear it:
 * it says nothing but "failed".
 */
export function paymentReturnScript(): string {
  return `(function(){try{if(window.parent===window)return;var q=new URLSearchParams(location.search);if(/^(false|0)$/i.test(q.get("success")||"")&&!/^(true|1)$/i.test(q.get("pending")||""))window.parent.postMessage({type:"${MESSAGE_TYPE}"},"*")}catch(e){}})();`;
}
