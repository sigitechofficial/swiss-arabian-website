import { ApiClientError, CLIENT_ERROR_CODES } from "@/lib/api/apiError";
import { orderOfCheckout } from "../api/orders.service";
import type { OrderResponse } from "../types/checkout";

/** The request may have been worked on, only its answer never came: the line, or a gateway in between, failed. */
export function answerLost(error: unknown): boolean {
  if (error instanceof ApiClientError) {
    return error.code === CLIENT_ERROR_CODES.unreachable || error.code === CLIENT_ERROR_CODES.unexpectedResponse;
  }
  return error instanceof TypeError;
}

/** How long to wait before each question: the server may still be writing the order. */
export const ASK_AGAIN_AFTER_MS = [1000, 3000, 5000];

/**
 * 642: the order a checkout placed although "place order" got no answer. Asked a few times by itself, so a short gap in the
 * line never reaches the shopper. Null: none found, or the server could not be asked.
 */
export async function orderPlacedAnyway(
  checkoutSessionId: string,
  waits: readonly number[] = ASK_AGAIN_AFTER_MS,
): Promise<OrderResponse | null> {
  for (const wait of waits) {
    await new Promise((resolve) => setTimeout(resolve, wait));
    const order = await orderOfCheckout(checkoutSessionId).catch(() => null);
    if (order) return order;
  }
  return null;
}
