"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useFailureToast } from "@/components/ui/Toaster";
import { useApiMutation } from "@/lib/api/queryHooks";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { afterSalesKeys } from "../api/afterSales.keys";
import { cancelAfterSalesRequest } from "../api/afterSales.service";
import type { StorefrontExchangeSummaryView, StorefrontReturnSummaryView } from "../types/afterSales";
import { afterSalesErrorMessage } from "../utils/afterSalesErrors";
import { refreshOrderQueries } from "../utils/refreshOrderQueries";
import type { ExchangeGuestProof } from "./useExchangeMoney";

/**
 * Cancelling an own return / exchange from its card, every brand: the button asks first, and the
 * lists are read again afterwards, also when it was too late (the card then shows where it is now).
 */
export function useCancelRequest(
  request: StorefrontReturnSummaryView | StorefrontExchangeSummaryView,
  guest?: ExchangeGuestProof,
) {
  const t = useShopCopy();
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState(false);
  const mutation = useApiMutation(cancelAfterSalesRequest, {
    onSettled: () => {
      setAsking(false);
      void queryClient.invalidateQueries({ queryKey: afterSalesKeys.all });
      refreshOrderQueries(queryClient);
    },
  });
  const error = mutation.error ? afterSalesErrorMessage(mutation.error, t) : null;
  useFailureToast(error, { inline: true });
  return {
    /** Offer it: the server says the request can still be cancelled. */
    offered: request.canCancel === true,
    asking,
    ask: () => setAsking(true),
    keep: () => setAsking(false),
    confirm: () =>
      mutation.mutate(
        "returnNumber" in request
          ? { kind: "return", id: request.returnRequestId, guest }
          : { kind: "exchange", id: request.exchangeRequestId, guest },
      ),
    cancelling: mutation.isPending,
    error,
  };
}
