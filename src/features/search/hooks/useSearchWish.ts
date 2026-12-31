"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/Toaster";
import { customerAccountKeys } from "@/features/account/api/customerAccount.keys";
import { setCommunicationPreference } from "@/features/account/api/customerAccount.service";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { useApiMutation, useApiQuery } from "@/lib/api/queryHooks";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useAuthStore } from "@/stores/useAuthStore";
import {
  getSearchWishesOffered,
  saveSearchWish,
  searchWishKeys,
  type SearchWishStatus,
} from "../api/searchWishes.service";

export type SearchWishStage = "ask" | "consent" | "saved";

/**
 * "Tell me when you have it" on a search without results, for every brand (each draws its own block).
 * Render it for one search only (`key` = the words). The email is marketing: without the shopper's yes
 * the server answers CONSENT_NEEDED, and the yes given here is the account page's own email choice.
 *
 * `lineRef`: the block's one line of text. It stays while its words and the buttons below change, so the
 * focus goes to it then: the button that was pressed is gone.
 */
export function useSearchWish({
  words,
  lineRef,
  onHasResults,
}: {
  words: string;
  lineRef: RefObject<HTMLElement | null>;
  /** The shop has products for these words by now: search again. */
  onHasResults: () => void;
}) {
  const t = useShopCopy();
  const queryClient = useQueryClient();
  const market = useSelectedCatalogMarket();
  const bootstrapped = useAuthStore((state) => state.bootstrapped);
  const signedIn = useAuthStore((state) => state.isAuthenticated);
  const [stage, setStage] = useState<SearchWishStage>("ask");
  const sending = useRef(false);

  const offered = useApiQuery(
    searchWishKeys.offered(market?.zoneCode ?? "", market?.salesChannelCode ?? ""),
    () => getSearchWishesOffered(market),
    { enabled: Boolean(market), retry: false },
  );

  const send = useApiMutation(async (agreed: boolean): Promise<SearchWishStatus> => {
    if (agreed) {
      await setCommunicationPreference("EMAIL", true);
      void queryClient.invalidateQueries({ queryKey: customerAccountKeys.communication() });
    }
    try {
      return (await saveSearchWish(words, market)).status;
    } catch {
      return "NOT_AVAILABLE";
    }
  });

  const submit = (agreed: boolean) => {
    if (sending.current) return;
    sending.current = true;
    const failed = () => toast(t("searchWish.failed"), "error");
    // These callbacks do not run once the shopper has left this search.
    send.mutate(agreed, {
      onSuccess: (status) => {
        if (status === "SAVED") {
          setStage("saved");
          void queryClient.invalidateQueries({ queryKey: customerAccountKeys.searchAlerts() });
        } else if (status === "CONSENT_NEEDED" && !agreed) {
          setStage("consent");
        } else {
          setStage("ask");
          if (status === "HAS_RESULTS") onHasResults();
          else failed();
        }
      },
      onError: failed,
      onSettled: () => {
        sending.current = false;
      },
    });
  };

  const shownStage = useRef(stage);
  useEffect(() => {
    if (shownStage.current === stage) return;
    shownStage.current = stage;
    lineRef.current?.focus();
  }, [stage, lineRef]);

  return {
    /** Nothing is shown until the market offers it and it is known whether the shopper is signed in. */
    shown: bootstrapped && offered.data?.offered === true,
    signedIn,
    stage,
    busy: send.isPending,
    ask: () => submit(false),
    agree: () => submit(true),
    decline: () => {
      if (!sending.current) setStage("ask");
    },
  };
}

/** The block's line for each stage, a message key. */
export const SEARCH_WISH_LINE = {
  ask: "searchWish.line",
  consent: "searchWish.consent",
  saved: "searchWish.saved",
} as const satisfies Record<SearchWishStage, string>;
