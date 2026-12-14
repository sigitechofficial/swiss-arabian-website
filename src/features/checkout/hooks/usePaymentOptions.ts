"use client";

import { useEffect, useRef, useState } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { PaymentMethodOption } from "../types/checkout";
import type { InlinePaymentSession } from "../utils/startPayment";
import { isPaymobCardMethod, isPaymobWalletMethod, isStripePaymentMethod } from "../utils/methodLabels";
import { defaultRowKey, paymentGroups, type PayRow } from "../utils/paymentOptions";
import { loadPaymobPixel } from "../utils/paymobPixel";
import { useWalletAvailability } from "./useWalletAvailability";
import type { TabbyLang } from "../utils/tabby";
import type { TabbyPrescore } from "./useTabbyPrescore";
import type { TamaraPrecheck } from "./useTamaraPrecheck";

/**
 * The payment step's choices: rows for each zone method (Stripe and Paymob
 * split into wallet / card surfaces), the active row, whether its card form
 * opens in the page, and the "pay now" guard against double submits.
 */
export function usePaymentOptions(input: {
  methods: PaymentMethodOption[];
  selectedId: string | null;
  submitting: boolean;
  amountPayable?: number | null;
  inlinePayment?: InlinePaymentSession | null;
  onSelect: (id: string) => void | Promise<void>;
  onPayNow?: () => void;
  tabbyPrescore?: TabbyPrescore;
  tabbyLang?: TabbyLang;
  tamaraPrecheck?: TamaraPrecheck;
}) {
  const {
    methods,
    selectedId,
    submitting,
    amountPayable,
    inlinePayment = null,
    onSelect,
    onPayNow = () => undefined,
    tabbyPrescore = { state: "idle" },
    tabbyLang = "en",
    tamaraPrecheck = { state: "idle" },
  } = input;
  const covered = amountPayable === 0;
  const opening = useRef(false);
  const [optionKey, setOptionKey] = useState<string | null>(null);
  const t = useShopCopy();
  // A Paymob card is on offer: fetch Paymob's script now, so its card form is quick to appear
  // when the shopper picks it (C104). Added once; a later mount reuses it.
  const offersPaymob = methods.some((method) => isPaymobCardMethod(method));
  useEffect(() => {
    if (!offersPaymob) return;
    const pixel = loadPaymobPixel();
    void pixel.promise.catch(() => undefined);
    return pixel.cancel;
  }, [offersPaymob]);

  // Apple Pay / Google Pay only when this device can pay with them (QA-57), through Stripe or
  // Paymob's own page (D195).
  const wallets = useWalletAvailability(
    methods.some((method) => isStripePaymentMethod(method) || isPaymobWalletMethod(method)),
  );
  const groups = paymentGroups(methods, tabbyPrescore, tabbyLang, tamaraPrecheck, t, wallets);
  const rows = groups.flatMap((group) => group.rows);
  const selected = methods.find((method) => method.zonePaymentMethodId === selectedId) ?? null;
  const fallbackKey = selected ? defaultRowKey(selected) : null;
  // The shopper's option applies while it belongs to the selected method;
  // otherwise the selected method's default option is active.
  const chosenRow = rows.find((row) => row.key === optionKey);
  const activeKey =
    chosenRow && (!selected || chosenRow.zoneId === selected.zonePaymentMethodId) ? optionKey : fallbackKey;
  const activeRow = rows.find((row) => row.key === activeKey) ?? null;
  const selectedOpensHere = Boolean(
    activeRow?.surface &&
      activeRow.provider === "paymob" &&
      selected &&
      selected.zonePaymentMethodId === activeRow.zoneId &&
      selected.providerCode?.toLowerCase() === "paymob",
  );

  useEffect(() => {
    if (!submitting && !inlinePayment) opening.current = false;
  }, [submitting, inlinePayment]);

  function payNow() {
    if (submitting || opening.current) return;
    opening.current = true;
    onPayNow();
    window.setTimeout(() => {
      opening.current = false;
    }, 0);
  }

  function pick(row: PayRow) {
    if (row.disabled) return;
    setOptionKey(row.key);
    if (row.zoneId && row.zoneId !== selectedId) void onSelect(row.zoneId);
  }

  /** The provider's card / wallet form for this row is ready to mount. */
  const formReady = (row: PayRow) =>
    Boolean(
      row.key === activeKey &&
        row.surface &&
        inlinePayment &&
        ((row.provider === "stripe" && inlinePayment.provider === "stripe") ||
          (row.provider === "paymob" && inlinePayment.provider === "paymob")),
    );

  // The page's own submit button is hidden while a provider form takes over paying.
  const hideSubmit =
    !covered &&
    (Boolean(inlinePayment) || selectedOpensHere || Boolean(selected && isStripePaymentMethod(selected)));

  return {
    covered,
    groups,
    rows,
    selected,
    activeKey,
    activeRow,
    selectedOpensHere,
    formReady,
    hideSubmit,
    pick,
    payNow,
  };
}
