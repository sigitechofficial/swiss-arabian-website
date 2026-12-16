"use client";

import { useMemo } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { AfterSalesOptions } from "../types/afterSales";
import { afterSalesFlowHref } from "../utils/afterSalesFlow";
import { resolveAfterSalesActions } from "../utils/afterSalesOptions";
import { afterSalesShipping, isOrderEligibleForAfterSales } from "../utils/eligibility";
import {
  useCustomerAfterSalesOptions,
  useCustomerExchangesFeed,
  useCustomerReturnsFeed,
  useGuestAfterSalesOptions,
  useGuestExchanges,
  useGuestReturns,
} from "./useAfterSales";
import { useLastDayFormat } from "./useRequestDate";
import type { TrackingProof } from "@/features/tracking/api/orderTracking.service";
import type { CustomerOrderState } from "@/features/orders/utils/orderStatus";

/** The later of the return / exchange deadlines among those offered. */
function lastDayToAsk(options: AfterSalesOptions | undefined): string | null {
  if (!options) return null;
  const days = [options.returns, options.exchanges]
    .filter((option) => option.allowed && option.eligibleUntil)
    .map((option) => option.eligibleUntil as string)
    .sort();
  return days.at(-1) ?? null;
}

/**
 * The order page's returns and exchanges for a signed-in customer, for every
 * brand: whether a return or exchange can be started (the market's settings,
 * from the backend), why not, until when, where the guided flow is, and this
 * order's requests so far.
 */
export function useOrderAfterSales({
  orderId,
  customerState,
}: {
  orderId: string;
  /** The order's customer state from the server (order state split). */
  customerState: Pick<CustomerOrderState, "progressStep"> | null | undefined;
}) {
  const t = useShopCopy();
  const lastDay = useLastDayFormat();
  const eligible = isOrderEligibleForAfterSales(customerState);
  const returns = useCustomerReturnsFeed(null, orderId);
  const exchanges = useCustomerExchangesFeed(null, orderId);
  const options = useCustomerAfterSalesOptions(orderId);
  const actions = resolveAfterSalesActions(options.data, afterSalesShipping(customerState), t, lastDay);
  const returnItems = useMemo(() => returns.data?.pages.flatMap((page) => page.items) ?? [], [returns.data]);
  const exchangeItems = useMemo(() => exchanges.data?.pages.flatMap((page) => page.items) ?? [], [exchanges.data]);

  return {
    eligible,
    canStart: actions.canReturn || actions.canExchange,
    canReturn: actions.canReturn,
    canExchange: actions.canExchange,
    eligibleUntil: lastDayToAsk(options.data),
    flowHref: afterSalesFlowHref({ orderId }),
    notes: actions.notes,
    returnItems,
    exchangeItems,
  };
}

/** The same for a guest's order (tracking page, order number + access token). */
export function useGuestOrderAfterSales({
  orderNumber,
  proof,
  customerState,
}: {
  orderNumber: string;
  /** Null until the guest has opened the order (nothing is loaded). */
  proof: TrackingProof | null;
  /** The order's customer state from the server (order state split). */
  customerState: Pick<CustomerOrderState, "progressStep"> | null | undefined;
}) {
  const t = useShopCopy();
  const lastDay = useLastDayFormat();
  const eligible = isOrderEligibleForAfterSales(customerState);
  const returns = useGuestReturns(orderNumber, proof);
  const exchanges = useGuestExchanges(orderNumber, proof);
  const options = useGuestAfterSalesOptions(orderNumber, proof);
  const actions = resolveAfterSalesActions(options.data, afterSalesShipping(customerState), t, lastDay);

  return {
    eligible,
    canStart: actions.canReturn || actions.canExchange,
    canReturn: actions.canReturn,
    canExchange: actions.canExchange,
    eligibleUntil: lastDayToAsk(options.data),
    flowHref: afterSalesFlowHref({ orderNumber }),
    notes: actions.notes,
    returnItems: returns.data?.items ?? [],
    exchangeItems: exchanges.data?.items ?? [],
  };
}
