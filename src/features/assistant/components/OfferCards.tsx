"use client";

import type { AccentClass } from "./accentClass";
import { useEffect, useState } from "react";
import { useSignInLink } from "@/features/auth/hooks/useSignInLink";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useAssistantCopy } from "@/features/assistant/assistantCopy";
import type { AssistantOfferCard } from "../types";

/** The offer's own page, its product list, its collection or (an offer on everything) the whole shop; anything else is not linked. */
const OFFER_PAGE =
  /^\/(?:offers\/[a-z0-9][a-z0-9_%-]*|collections\/[a-z0-9][a-z0-9_%-]*|products\?offer=[a-z0-9][a-z0-9_%-]*|products)$/i;

/**
 * One live offer as the shop words it (UAE-G155): what you get, how to qualify, the last day, the code
 * with a Copy button when the shop shows it, and a button to the offer's products. A code the shop does
 * not show is never guessed: the card then says a code is needed at checkout.
 */
function OfferCard({
  offer,
  accent,
  pieces,
}: {
  offer: AssistantOfferCard;
  accent: AccentClass;
  /** This offer's "Show pieces for …" from the answer, asked in the chat: on its own card, not loose under the list. */
  pieces?: { label: string; onAsk: () => void; disabled?: boolean };
}) {
  const copy = useAssistantCopy();
  const signIn = useSignInLink();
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
  // The big number of the offer ("30% off ..."), when it names one; else a tag icon.
  const percent =
    /(\d{1,3}(?:\.\d+)?)\s?%/.exec(offer.benefit || offer.title)?.[1] ?? null;
  // "On selected pieces." after "30% off selected pieces." says the same twice: shown once.
  const plain = (text: string) =>
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  const qualify =
    offer.qualify &&
    !plain(offer.benefit).includes(plain(offer.qualify).replace(/^on /, ""))
      ? offer.qualify
      : null;
  return (
    <li
      data-assistant-offer
      className="overflow-hidden rounded-[8px] bg-white text-label leading-snug shadow-[0_1px_2px_rgba(36,31,27,0.04),0_8px_24px_rgba(36,31,27,0.06)]"
    >
      <div className="flex items-start gap-3 p-3.5">
        {/* A small round mark: the offer's number in the brand colour on a pale ground, not a filled block. */}
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[rgb(140_68_53/0.08)] text-[var(--copper)]"
        >
          {percent ? (
            <span className="text-label font-medium leading-none" dir="ltr">
              {percent}%
            </span>
          ) : (
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" />
              <circle
                cx="7.5"
                cy="7.5"
                r="1.2"
                fill="currentColor"
                stroke="none"
              />
            </svg>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p dir="auto" className="m-0 text-body-sm font-medium text-brand-ink">
            {offer.title}
          </p>
          {offer.benefit ? (
            <p dir="auto" className="m-0 mt-0.5 text-black/75">
              {offer.benefit}
            </p>
          ) : null}
          {qualify ? (
            <p dir="auto" className="m-0 mt-0.5 text-black/55">
              {qualify}
            </p>
          ) : null}
          {offer.endsOn ? (
            <p
              className="m-0 mt-2 inline-flex items-center gap-1 rounded-full bg-brand-surface px-2.5 py-1 text-xs font-medium text-black/70"
              data-assistant-offer-ends
            >
              <svg
                aria-hidden="true"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              {copy("assistant.offers.ends", { date: offer.endsOn })}
            </p>
          ) : null}
        </div>
      </div>
      <div className="flex flex-col gap-2 px-3.5 pb-3.5 ps-[4.125rem] empty:hidden">
        {offer.needsCode && offer.code ? (
          <div
            className="mt-2.5 flex items-center gap-2"
            data-assistant-offer-code
          >
            <span className="text-xs text-black/60">
              {copy("assistant.offers.code")}
            </span>
            <bdi
              dir="ltr"
              translate="no"
              className="rounded-md border border-dashed border-black/30 bg-brand-surface px-2 py-1 font-mono text-caption font-semibold tracking-wide"
            >
              {offer.code}
            </bdi>
            <button
              type="button"
              onClick={() => void copyCode(offer.code!)}
              className="cursor-pointer rounded-full border border-black/20 bg-white px-3 py-1 text-xs font-semibold text-brand-ink transition hover:border-black/40"
              aria-label={copy("assistant.offers.copyLabel", {
                code: offer.code,
              })}
            >
              {copied === "done"
                ? copy("assistant.offers.copied")
                : copy("assistant.offers.copy")}
            </button>
            <span role="status" className="sr-only">
              {copied === "done"
                ? copy("promo.codeCopied", { code: offer.code })
                : ""}
            </span>
          </div>
        ) : offer.needsCode ? (
          <p className="m-0 mt-1.5 text-xs text-black/60">
            {copy("assistant.offers.enterCode")}
          </p>
        ) : null}
        {copied === "failed" ? (
          <p role="alert" className="m-0 mt-1 text-xs text-red-700">
            {copy("promo.copyFailed")}
          </p>
        ) : null}
        {offer.signInToUse ? (
          <p
            className="m-0 mt-1.5 text-xs text-black/60"
            data-assistant-offer-sign-in
          >
            {copy("assistant.offers.signInFirst")}{" "}
            <LocaleLink
              {...signIn}
              className="text-brand-ink underline underline-offset-2"
            >
              {copy("assistant.offers.signIn")}
            </LocaleLink>
          </p>
        ) : null}
        {page || pieces ? (
          <div className="flex flex-wrap items-center gap-2">
            {page ? (
              <LocaleLink
                href={page}
                data-assistant-offer-shop
                className={`inline-flex h-8 items-center justify-center rounded-full px-3.5 text-caption font-medium text-white no-underline transition hover:opacity-90 ${accent}`}
              >
                {copy("assistant.offers.shop")}
              </LocaleLink>
            ) : null}
            {pieces ? (
              <button
                type="button"
                data-assistant-offer-pieces
                disabled={pieces.disabled}
                onClick={pieces.onAsk}
                className="inline-flex h-8 cursor-pointer items-center justify-center rounded-full border border-black/[0.14] bg-white px-3.5 text-caption font-medium text-brand-ink transition hover:border-brand-strong disabled:opacity-50"
              >
                {copy("assistant.offers.seePieces")}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </li>
  );
}

/** The live offers an answer is about, as cards under it. */
export function OfferCards({
  offers,
  accent,
  piecesFor,
}: {
  offers: AssistantOfferCard[];
  accent: AccentClass;
  /** The answer's "Show pieces for …" button of an offer, if it has one. */
  piecesFor?: (offer: AssistantOfferCard) => { label: string; onAsk: () => void; disabled?: boolean } | undefined;
}) {
  const copy = useAssistantCopy();
  if (offers.length === 0) return null;
  return (
    <ul
      className="m-0 flex list-none flex-col gap-2 p-0"
      aria-label={copy("assistant.offers.label")}
      data-assistant-offers
    >
      {offers.map((offer) => (
        <OfferCard key={offer.campaignCode} offer={offer} accent={accent} pieces={piecesFor?.(offer)} />
      ))}
    </ul>
  );
}
