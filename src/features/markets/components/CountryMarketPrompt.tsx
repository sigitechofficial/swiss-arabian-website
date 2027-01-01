"use client";

import { DecisionCard } from "@/components/ui/DecisionDialog";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useCountryMarketSuggestion } from "@/features/markets/hooks/useCountryMarketSuggestion";

/**
 * "Shopping from Saudi Arabia? Switch to KSA": shown when the shopper's current
 * country has its own market and it is not the one in use. Never switches by
 * itself. One card for every brand, on the shared brand tokens (DecisionCard).
 */
export function CountryMarketPrompt() {
  const suggestion = useCountryMarketSuggestion();
  const copy = useShopCopy();
  if (!suggestion) return null;
  const { current, countryName, switchTo, bagLineCount, accept, decline } = suggestion;
  // Both brands, one card on the shared brand tokens (owner 2026-12-12), above the bottom bars and
  // under no floating button.
  return (
    <DecisionCard
      cardKey="country-prompt"
      title={copy("market.countryPrompt.title", { country: countryName })}
      intro={
        <p className="m-0" data-country-market-prompt>
          {copy("market.countryPrompt.body", { current: current.label, country: countryName })}
          {/* The prompt is the only question (QA-42): it says what happens to the bag. */}
          {bagLineCount > 0 ? ` ${copy("market.countryPrompt.bagKept", { current: current.label })}` : null}
        </p>
      }
      primary={{ label: copy("market.countryPrompt.switch", { market: switchTo }), onClick: accept }}
      secondary={{ label: copy("market.countryPrompt.stay", { market: current.label }), onClick: decline }}
      // × and Escape: the same as staying, so the card never asks again this visit.
      onDismiss={decline}
      dismissLabel={copy("market.countryPrompt.close")}
    />
  );
}
