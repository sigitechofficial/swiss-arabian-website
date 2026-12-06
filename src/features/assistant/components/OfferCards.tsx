"use client";

import type { AccentClass } from "./accentClass";
import { useEffect, useState } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useAssistantCopy } from "@/features/assistant/assistantCopy";
import type { AssistantOfferCard } from "../types";

/** The offer's own page on this shop; anything else from the server is not linked. */
const OFFER_PAGE = /^\/offers\/[a-z0-9][a-z0-9_%-]*$/i;

/**
 * One live offer as the shop words it (UAE-G155): what you get, how to qualify, the last day, the code
 * with a Copy button when the shop shows it, and a button to the offer's products. A code the shop does
 * not show is never guessed: the card then says a code is needed at checkout.
 */
function OfferCard({ offer, accent }: { offer: AssistantOfferCard; accent: AccentClass }) {
  const copy = useAssistantCopy();
  const [copied, setCopied] = useState<"done" | "failed" | null>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), 2200);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied("done");
    } catch {
      setCopied("failed");
    }
  };

  const page = offer.path && OFFER_PAGE.test(offer.path) ? offer.path : null;
  return (
    <li
      data-assistant-offer
      className="rounded-xl border border-black/10 bg-white p-3.5 text-[13px] leading-snug shadow-sm"
    >
      <p dir="auto" className="m-0 font-semibold text-sa-primary">
        {offer.title}
      </p>
      {offer.benefit ? (
        <p dir="auto" className="m-0 mt-1">
          {offer.benefit}
        </p>
      ) : null}
      {offer.qualify ? (
        <p dir="auto" className="m-0 mt-1 text-black/65">
          {offer.qualify}
        </p>
      ) : null}
      {offer.endsOn ? (
        <p className="m-0 mt-1.5 text-xs font-medium" data-assistant-offer-ends>
          {copy("assistant.offers.ends", { date: offer.endsOn })}
        </p>
      ) : null}
      {offer.needsCode && offer.code ? (
        <div className="mt-2.5 flex items-center gap-2" data-assistant-offer-code>
          <span className="text-xs text-black/60">{copy("assistant.offers.code")}</span>
          <bdi
            dir="ltr"
            translate="no"
            className="rounded-md border border-dashed border-black/30 bg-[#faf7f2] px-2 py-1 font-mono text-[12px] font-semibold tracking-wide"
          >
            {offer.code}
          </bdi>
          <button
            type="button"
            onClick={() => void copyCode(offer.code!)}
            className="cursor-pointer rounded-full border border-black/20 bg-white px-3 py-1 text-xs font-semibold text-sa-primary transition hover:border-black/40"
            aria-label={copy("assistant.offers.copyLabel", { code: offer.code })}
          >
            {copied === "done" ? copy("assistant.offers.copied") : copy("assistant.offers.copy")}
          </button>
          <span role="status" className="sr-only">
            {copied === "done" ? copy("promo.codeCopied", { code: offer.code }) : ""}
          </span>
        </div>
      ) : offer.needsCode ? (
        <p className="m-0 mt-1.5 text-xs text-black/60">{copy("assistant.offers.enterCode")}</p>
      ) : null}
      {copied === "failed" ? (
        <p role="alert" className="m-0 mt-1 text-xs text-red-700">
          {copy("promo.copyFailed")}
        </p>
      ) : null}
      {offer.signInToUse ? (
        <p className="m-0 mt-1.5 text-xs text-black/60" data-assistant-offer-sign-in>
          {copy("assistant.offers.signInFirst")}{" "}
          <LocaleLink href="/login" className="text-sa-primary underline underline-offset-2">
            {copy("assistant.offers.signIn")}
          </LocaleLink>
        </p>
      ) : null}
      {page ? (
        <LocaleLink
          href={page}
          data-assistant-offer-shop
          className={`mt-3 flex items-center justify-center rounded-full py-2 text-center text-[12px] font-semibold text-white no-underline transition hover:opacity-90 ${accent}`}
        >
          {copy("assistant.offers.shop")}
        </LocaleLink>
      ) : null}
    </li>
  );
}

/** The live offers an answer is about, as cards under it. */
export function OfferCards({ offers, accent }: { offers: AssistantOfferCard[]; accent: AccentClass }) {
  const copy = useAssistantCopy();
  if (offers.length === 0) return null;
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0" aria-label={copy("assistant.offers.label")} data-assistant-offers>
      {offers.map((offer) => (
        <OfferCard key={offer.campaignCode} offer={offer} accent={accent} />
      ))}
    </ul>
  );
}
