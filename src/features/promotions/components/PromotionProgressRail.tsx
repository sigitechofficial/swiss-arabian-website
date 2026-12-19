"use client";

import type { ReactNode } from "react";

import { GoalBasisNote } from "./GoalBasisNote";
import { useGiftAwards } from "../hooks/useGiftAwards";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { firstOwnText } from "@/lib/i18n/messages";
import { useShopHasOwnText } from "@/lib/i18n/ShopLocaleProvider";
import { useApplicablePromotions } from "../hooks/useApplicablePromotions";
import type { ProgressMark, ProgressRailLine } from "../types/promotions";
import { usePromotionProgressTracking } from "../hooks/usePromotionProgressTracking";
import { compactProgressView, goalPrimary, railTrack, rewardFill } from "../utils/progressView";
import { BagGoalFrame } from "./BagGoalFrame";
import { PromotionUnlockNote } from "./PromotionUnlockNote";
import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { formatMoney } from "@/lib/format/money";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useUiStore } from "@/stores/useUiStore";
import { ChevronRight } from "lucide-react";
import { usePromotionDiscovery } from "../hooks/usePromotionDiscovery";
import { mapDiscoveryOffers } from "../utils/offerVoucher";
import type { PdpOffer } from "../types/offerVoucher";
import { OfferGlyph } from "./OfferGlyph";
import { iconWell } from "./OffersForYou";
import {
  promoMark,
  promoMarkComplete,
  promoMarkCurrent,
  promoMarks,
  promoMarkState,
  shipBarClass,
  shipCopy,
  shipFill,
  shipTrack,
  shipVariant,
} from "@/styles/cartChrome";

export function PromotionProgressRail({
  surface = "cart",
  inset = true,
}: {
  surface?: string;
  /** Footer and summary parents already pad the rail. */
  inset?: boolean;
}) {
  const { data } = useApplicablePromotions();
  const progress = data?.progress;
  usePromotionProgressTracking(progress, data?.promotions.context.zoneCode ?? null, surface);
  const t = useShopCopy();
  const hasOwn = useShopHasOwnText();
  // QA-128: the free gifts in the bag, by their catalogue names, for "Free gift unlocked: …".
  // The bag's goals read like the offers sheet (owner 2026-12-13: "in offers for you the user has
  // clarity, in the cart none"): each goal is matched to its offer for its kind, icon and name.
  const discovery = usePromotionDiscovery();
  const offerByCode = new Map(
    mapDiscoveryOffers(discovery.data?.offers ?? [], t).map((offer) => [offer.id.toUpperCase(), offer]),
  );
  const giftViews = useGiftAwards(data?.promotions ?? null, data?.promotions.context.currencyCode ?? null).views;
  const giftNames = giftViews.flatMap((view) => (view.kind === "awarded" ? view.gifts.map((gift) => gift.title) : []));
  // The gift the shopper still has to choose, or may swap (the offer's "Customer chooses" setting).
  // The chooser belongs to the bag: checkout only says what the gift is.
  const choose = surface === "checkout" ? undefined : giftViews.find((view) => view.kind === "choose")?.open;
  // A gift waits to be chosen: its offer's goal is met, and the bag's gift line (checkout: the gift
  // section) asks for it, so the offer is never shown as a goal as well.
  const giftToChoose = giftViews.some((view) => view.kind === "choose");
  const change = surface === "checkout" ? null : (giftViews.flatMap((view) => (view.kind === "awarded" && view.change ? [view.change] : []))[0] ?? null);

  // The bag asks for a gift still to choose in one place only: this line. The gift section under the
  // items and the gift offer's own goal leave it out (owner 2026-12-19: three prompts for one gift).
  const compact = surface === "drawer" || surface === "cart" || surface === "checkout";
  const choosePrompt =
    compact && choose ? (
      <div className={`${railInset(surface, inset)} [:not(:empty)+&]:mt-3`} data-gift-goal="">
        <GiftGoal names={[]} choose={choose} change={null} t={t} hasOwn={hasOwn} />
      </div>
    ) : null;

  if (!progress) return <PromotionUnlockNoteAlone surface={surface} inset={inset} gift={choosePrompt} />;
  if (
    !progress.primary &&
    !progress.unlockedSummary &&
    !progress.unlocked.length &&
    !progress.secondary.length &&
    !progress.marks.length
  ) {
    // An empty rail (the server always sends one now) still shows the bag's notes,
    // e.g. "Buy 3 wasn't applied: Buy 1 Get 1 Free saves you more".
    return <PromotionUnlockNoteAlone surface={surface} inset={inset} gift={choosePrompt} />;
  }

  const meter =
    progress.primary && progress.primaryProgress != null
      ? progress.primaryProgress
      : null;
  const methodGap = /delivery method|طريقة توصيل/i.test(
    progress.primary?.message ?? "",
  );
  const variant = shipVariant(surface);
  const markClass = (state: string) =>
    [
      promoMark,
      state === "complete" ? promoMarkComplete : "",
      state === "current" ? promoMarkCurrent : "",
    ]
      .filter(Boolean)
      .join(" ");

  // Bag drawer, bag page and checkout summary share the compact rail: a "saved"
  // banner or bundle steps plus one note. Free gifts are listed as their own line
  // on all three, so the GWP unlock sentence and offer-conflict notes would only add noise.
  if (surface === "drawer" || surface === "cart" || surface === "checkout") {
    const insetClass = railInset(surface, inset);
    const view = compactProgressView(progress, { giftToChoose });
    // Free delivery is its own goal, drawn above the offers on every compact surface; an offer line
    // never hides it (owner 2026-12-13: "that free delivery banner line not showing"; Sapil draws both).
    const deliveryLine = <PromotionUnlockNote surface={surface} barOnly />;
    // The gift earned, or still to choose ("Not now" keeps it here), drawn like the delivery line and
    // right under it, so a bundle's steps stay with its products (QA-128; owner, 2026-12-17).
    const giftUnlocked = view.kind === "rail" && view.giftUnlocked && giftNames.length > 0;
    const delivery =
      giftUnlocked || choose ? (
        <>
          {deliveryLine}
          <div className={`${inset ? insetClass : ""} [:not(:empty)+&]:mt-3`} data-gift-goal="">
            <GiftGoal names={giftNames} choose={choose ?? null} change={change} t={t} hasOwn={hasOwn} />
          </div>
        </>
      ) : (
        deliveryLine
      );
    // No "wasn't applied" notes here (QA-82): the rail shows progress only.
    if (view.kind === "none") return inset ? <div className={`${insetClass} empty:hidden`}>{delivery}</div> : delivery;
    if (view.kind === "saved") {
      const headline = view.headline;
      return (
        <>
        {delivery}
        <div className={`${insetClass} [:not(:empty)+&]:mt-3`} aria-live="polite">
          <div
            className="flex items-center gap-2.5 rounded-full bg-[#8c4435] px-2.5 py-2 text-white"
            data-bundle-saved
          >
            <span
              className="grid size-6 shrink-0 place-items-center rounded-full bg-white"
              aria-hidden="true"
            >
              <span className="block h-[5px] w-[9px] -translate-y-px rotate-[-45deg] border-b-2 border-l-2 border-[#8c4435]" />
            </span>
            <p className="m-0 text-label leading-snug">
              {headline.split(/(\d+\s*%)/).map((part, index) =>
                /^\d+\s*%$/.test(part) ? (
                  <strong key={index} className="text-body-lg font-semibold">
                    {part}
                  </strong>
                ) : (
                  <span key={index}>{part}</span>
                ),
              )}
            </p>
          </div>
        </div>
        </>
      );
    }
    const note = view.note;
    const primaryGoal = goalPrimary(progress, { giftToChoose });
    const rewardMarks = progress.marks.some((mark) => mark.rewardType);
    // The other money goals, each its own way to save (the quantity nudge is the note; conflicts stay out).
    const offerOf = (code: string) => offerByCode.get(code.toUpperCase());
    const moreGoals = progress.secondary.filter(
      (line) =>
        line.campaignCode && line.mechanic !== "CONFLICT" && line.mechanic !== "QUANTITY" && !(choose && line.mechanic === "GWP"),
    );
    return (
      <>
      {delivery}
      <div className={`${insetClass} [:not(:empty)+&]:mt-3`} aria-live="polite">
        {primaryGoal ? (
          // A spend ladder too has its icon and kind (owner, 2026-12-17: without them its steps read as
          // part of the delivery line above).
          <GoalLine
            line={primaryGoal}
            offer={offerOf(primaryGoal.campaignCode)}
            meter={progress.marks.length === 0 && meter != null && !methodGap ? meter : null}
            ladder={rewardMarks}
          />
        ) : null}
        {progress.marks.length > 0 &&
        progress.marks.some((mark) => mark.rewardType) ? (
          <RewardRange
            marks={progress.marks}
            tone={surface === "drawer" ? "cream" : "paper"}
          />
        ) : progress.marks.length > 0 ? (
          <ol className="m-0 mt-3 flex list-none items-start p-0">
            {progress.marks.map((mark, index) => {
              const done = mark.state === "complete";
              const current = mark.state === "current";
              const reward = Boolean(mark.rewardType);
              return (
                <li
                  key={`${mark.tierId ?? mark.label}-${mark.detail}-${index}`}
                  className="relative min-w-0 flex-1 text-center"
                  aria-label={`${mark.label} ${mark.detail}`}
                >
                  {index > 0 ? (
                    <span
                      // QA-122: the line runs through the markers' centres (12px of 24px).
                      className={`absolute top-3 -start-1/2 h-px w-full -translate-y-1/2 ${done || current ? "bg-[#8c4435]" : "bg-[#e4d8cc]"}`}
                      aria-hidden="true"
                    />
                  ) : null}
                  <span
                    // QA-122: every step the same size, rings drawn inside: a done step (16px) next to a
                    // current one (16px + a 2px outer ring) looked like two sizes, off the line.
                    className={`relative z-[1] mx-auto grid size-6 place-items-center rounded-full ${done ? "bg-[#8c4435] text-white" : current ? "bg-white ring-2 ring-[#8c4435] ring-inset" : "bg-white ring-1 ring-[#e4d8cc] ring-inset text-[#9a9086]"}`}
                  >
                    {done ? (
                      <span className="block h-[5px] w-[8px] -translate-y-px rotate-[-45deg] border-b-[1.5px] border-l-[1.5px] border-white" />
                    ) : (
                      <RewardMarkIcon type={mark.rewardType} done={false} />
                    )}
                  </span>
                  <strong
                    className={`mt-1.5 block truncate text-caption font-medium ${current || done ? "text-[#1c1917]" : "text-[#9a9086]"}`}
                  >
                    {mark.label}
                  </strong>
                  {reward && mark.detail ? (
                    <span className="mt-0.5 block truncate text-caption text-[#6f6152]">
                      {mark.detail}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ol>
        ) : null}
        {moreGoals.length > 0 ? <MoreGoals lines={moreGoals} offerOf={offerOf} /> : null}
        {note ? (
          <p className="m-0 mt-2 text-caption text-[#6f6152]">{note}</p>
        ) : null}
      </div>
      </>
    );
  }

  return (
    <div className={shipBarClass(variant)} aria-live="polite">
      {progress.primary ? (
        <p className={shipCopy[variant]}>{progress.primary.message}</p>
      ) : null}
      {progress.marks.length > 0 ? (
        <ol className={promoMarks}>
          {progress.marks.map((mark) => (
            <li
              className={markClass(mark.state)}
              key={`${mark.label}-${mark.detail}`}
            >
              <span className={promoMarkState}>{mark.detail}</span>
              <strong>{mark.label}</strong>
            </li>
          ))}
        </ol>
      ) : null}
      {meter != null && !methodGap ? (
        <div
          className={shipTrack[variant]}
          data-ship-track=""
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(meter)}
          aria-valuetext={progress.primary?.message}
        >
          <div
            className={shipFill[variant]}
            style={{ width: `${Math.round(meter)}%` }}
          />
        </div>
      ) : null}
      {progress.unlockedSummary ? (
        <p className={shipCopy[variant]}>{progress.unlockedSummary}</p>
      ) : null}
      {progress.unlocked.map((line) => (
        <p
          className={shipCopy[variant]}
          key={`${line.campaignCode}:${line.message}`}
        >
          {line.message}
        </p>
      ))}
      {progress.secondary.map((line) => (
        <p
          className={shipCopy[variant]}
          key={`${line.mechanic}:${line.message}`}
        >
          {line.message}
          <GoalBasisNote line={line} />
        </p>
      ))}
    </div>
  );
}

/** No goal in progress: the delivery line and the bag's notes, in the same look and padding as with goals. */
function PromotionUnlockNoteAlone({
  surface,
  inset,
  gift = null,
}: {
  surface: string;
  inset: boolean;
  /** The gift still to choose: the bag's one prompt for it, even with no offer progress. */
  gift?: ReactNode;
}) {
  const line = (
    <>
      <PromotionUnlockNote surface={surface} />
      {gift}
    </>
  );
  // No wrapper where the parent pads: it hides itself when there is nothing inside (QA-114).
  return inset ? <div className={`${railInset(surface, inset)} empty:hidden`}>{line}</div> : line;
}

/** The rail's own padding where its parent has none. */
function railInset(surface: string, inset: boolean): string {
  if (!inset) return "pb-0";
  if (surface === "drawer") return "px-[22px] pt-3";
  return surface === "cart" ? "px-[22px] pt-5 pb-1" : "mb-4";
}

/** A money amount ("⁦⃃10.00⁩", "AED 10") or a percentage inside a server sentence, set in bold. */
const AMOUNT_PART = /(\u2066[^\u2069]+\u2069|\b[A-Z]{3}\s[\d,]+(?:\.\d+)?|\d+(?:[.,]\d+)?\s*%)/;

function Emphasised({ message }: { message: string }) {
  return (
    <>
      {message.split(AMOUNT_PART).map((part, index) =>
        index % 2 === 1 ? (
          <strong key={index} className="font-semibold text-[var(--ink)]">
            {part}
          </strong>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

/**
 * One goal of the bag as something to act on (owner 2026-12-13: "the bag discount line isn't
 * interactive at all and looks lifeless"): what it unlocks as an icon, the server's sentence with the
 * amount in bold, its own bar that moves as the bag changes, and the offer's page behind the whole row.
 */
function GoalLine({
  line,
  offer,
  meter,
  compact = false,
  ladder = false,
}: {
  line: ProgressRailLine;
  /** The offer this goal belongs to (kind, icon, name), as the offers sheet shows it. */
  offer?: PdpOffer;
  meter: number | null;
  compact?: boolean;
  /** A spend ladder (its steps are drawn under the line): keeps its kind when its offer is not known. */
  ladder?: boolean;
}) {
  const t = useShopCopy();
  const hasOwn = useShopHasOwnText();
  const icon = offer?.icon ?? (ladder ? "tiers" : null);
  const tag = offer?.tag ?? (ladder ? t(firstOwnText(hasOwn, ["promo.tag.tiers", "promo.tag.tag"] as const)) : null);
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  // O4: where the offer's own setting sends the shopper (the server's destination); an older server
  // without it: the offers sheet's own link for the same offer. Never a made-up `/offers/<code>`.
  const target = line.destination ? line.destination.path : offer?.action && "href" in offer.action ? offer.action.href : null;
  const body = (
    <>
      {icon ? (
        <span
          className={`grid shrink-0 place-items-center rounded-full ${iconWell[icon]} ${compact ? "size-8 [&_svg]:size-3.5" : "size-10"}`}
          aria-hidden="true"
        >
          <OfferGlyph icon={icon} />
        </span>
      ) : (
        <span
          className={`grid shrink-0 place-items-center rounded-full bg-copper/12 text-copper ${compact ? "size-6" : "size-8"}`}
          aria-hidden="true"
        >
          <RewardMarkIcon type={line.rewardType ?? "FIXED_AMOUNT"} done={false} />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        {tag ? (
          // What it is, then what to do: kind and name as on the offers sheet, the server's next
          // step under the bar ("Add ⃃10 more to unlock Free Gift").
          <>
            <span className="block font-sans text-caption leading-tight font-bold tracking-[0.12em] text-copper uppercase">
              {tag}
            </span>
            {offer ? <span className={`mt-0.5 block font-sans leading-snug font-semibold text-[var(--ink)] ${compact ? "text-label" : "text-body-sm"}`}>
              {offer.title}
            </span> : null}
          </>
        ) : null}
        <span
          className={`block font-sans leading-snug ${offer ? "text-[var(--ink-2)]" : "text-[var(--ink)]"} ${compact || offer ? "text-caption" : "text-label"} ${tag && meter == null ? "mt-0.5" : ""} ${offer && meter != null ? "order-last mt-1" : ""}`}
        >
          <Emphasised message={line.message} />
          <GoalBasisNote line={line} />
        </span>
        {meter != null ? (
          <span
            className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[var(--line)]"
            data-ship-track=""
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(meter)}
            aria-valuetext={line.message}
          >
            <span
              className="block h-full rounded-full bg-copper transition-[width] duration-700 ease-out motion-reduce:transition-none"
              style={{ width: `${Math.round(meter)}%` }}
            />
          </span>
        ) : null}
      </span>
      {target ? (
        <ChevronRight
          size={compact ? 14 : 16}
          className="shrink-0 self-center text-copper transition-transform group-hover/goal:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover/goal:-translate-x-0.5"
          aria-hidden="true"
        />
      ) : null}
    </>
  );
  // The icon stands at the top, level with the kind, as on the delivery and gift lines (owner, 2026-12-17).
  const row = `group/goal -mx-2 flex items-start gap-3 rounded-[10px] px-2 ${compact ? "py-1.5" : "py-2"}`;
  if (!target) return <div className={row}>{body}</div>;
  return (
    <LocaleLink
      href={target}
      className={`${row} no-underline transition-colors hover:bg-copper/6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper`}
      onClick={() => setCartOpen(false)}
      data-goal={line.campaignCode}
    >
      {body}
    </LocaleLink>
  );
}

/** The bag's other goals behind one line ("2 more ways to save"), each a link to its offer. */
function MoreGoals({
  lines,
  offerOf,
}: {
  lines: ProgressRailLine[];
  offerOf: (code: string) => PdpOffer | undefined;
}) {
  const t = useShopCopy();
  return (
    <details className="group/more mt-1">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 py-1.5 font-sans text-caption font-medium text-copper underline-offset-[3px] hover:underline [&::-webkit-details-marker]:hidden">
        {t("promotions.goals.more", { count: lines.length })}
        <ChevronRight size={12} className="rotate-90 transition-transform group-open/more:-rotate-90" aria-hidden="true" />
      </summary>
      <div className="mt-1">
        {lines.map((line) => (
          <GoalLine key={`${line.campaignCode}:${line.message}`} line={line} offer={offerOf(line.campaignCode)} meter={null} compact />
        ))}
      </div>
    </details>
  );
}

function RewardRange({
  marks,
  tone,
}: {
  marks: ProgressMark[];
  tone: "cream" | "paper";
}) {
  const fill = Math.max(0, Math.min(100, rewardFill(marks)));
  const currency = useMarketCurrency();
  // The spend in the house money style ("⃃300") when the step says its threshold (QA-82).
  const spendOf = (mark: ProgressMark) => {
    const amount = Number(mark.threshold);
    return mark.threshold && currency && Number.isFinite(amount)
      ? formatMoney(amount, currency, { trimWholeAmounts: true })
      : mark.detail;
  };
  const idle = tone === "cream" ? "bg-[var(--cream,#faf6ee)]" : "bg-white";
  // The track runs between the first and last circle centres; the fill is a share of it (R-L31).
  const track = railTrack(marks.length);
  return (
    <div className="relative mt-3.5 font-sans">
      <span
        className="absolute top-[13px] h-0.5 -translate-y-1/2 rounded-full bg-[#eadfd2]"
        style={{ insetInlineStart: `${track.edge}%`, insetInlineEnd: `${track.edge}%` }}
        aria-hidden="true"
      />
      <span
        className="absolute top-[13px] h-0.5 -translate-y-1/2 rounded-full bg-[#8c4435] transition-[width] duration-500 ease-out"
        style={{ insetInlineStart: `${track.edge}%`, width: `${(track.span * fill) / 100}%` }}
        aria-hidden="true"
      />
      <ol className="relative m-0 flex list-none p-0">
        {marks.map((mark, index) => {
          const done = mark.state === "complete";
          const current = mark.state === "current";
          const spend = spendOf(mark);
          return (
            <li
              key={`${mark.tierId ?? mark.label}-${mark.detail}-${index}`}
              className="min-w-0 flex-1 text-center"
              aria-label={`${mark.label} ${spend}`}
              aria-current={current ? "step" : undefined}
            >
              <span
                className={`relative z-[1] mx-auto grid size-[26px] place-items-center rounded-full ${done ? "bg-[#8c4435] text-white" : `${idle} text-[#b3a496] ring-1 ring-[#e7d8c8]`}`}
              >
                {done ? (
                  <span className="block h-[5px] w-[8px] -translate-y-px rotate-[-45deg] border-b-[1.5px] border-l-[1.5px] border-white" />
                ) : (
                  <RewardMarkIcon type={mark.rewardType} done={false} />
                )}
              </span>
              <strong
                className={`mt-2 block truncate text-caption leading-tight font-semibold ${done ? "text-[#1c1917]" : current ? "text-copper" : "text-[#b3a496]"}`}
              >
                {mark.label}
              </strong>
              {spend ? (
                <span className="mt-0.5 block truncate text-caption font-normal text-[#b3a496]" dir="ltr">
                  {spend}
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function RewardMarkIcon({ type, done }: { type?: string; done: boolean }) {
  const stroke = done ? "#fff" : "currentColor";
  if (type === "FREE_GIFT") {
    return (
      <svg className="shrink-0" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
        <rect
          x="1.5"
          y="5"
          width="9"
          height="5.5"
          rx="0.6"
          fill="none"
          stroke={stroke}
          strokeWidth="1"
        />
        <path
          d="M1.5 5h9M6 5v5.5M3.2 5c0-1.3 1-2.2 2.1-1.4.4.3.7.8.7 1.4M8.8 5c0-1.3-1-2.2-2.1-1.4-.4.3-.7.8-.7 1.4"
          fill="none"
          stroke={stroke}
          strokeWidth="1"
        />
      </svg>
    );
  }
  if (type === "FREE_SHIPPING") {
    return (
      <svg className="shrink-0" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
        <path
          d="M1 7.5V4.5h6.2v3M7.2 5.2h2.1L11 7.2v1.8H1"
          fill="none"
          stroke={stroke}
          strokeWidth="1"
        />
        <circle cx="3.2" cy="9" r="0.8" fill={stroke} />
        <circle cx="8.8" cy="9" r="0.8" fill={stroke} />
      </svg>
    );
  }
  if (type === "PERCENTAGE") {
    return <span className="text-caption font-semibold leading-none">%</span>;
  }
  if (type === "FIXED_AMOUNT") {
    return (
      <svg className="shrink-0" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
        <path
          d="M2 7.2 7.2 2l2.6 2.6L4.6 9.8 2 7.2z"
          fill="none"
          stroke={stroke}
          strokeWidth="1"
        />
        <circle cx="8.2" cy="3.6" r="0.6" fill={stroke} />
      </svg>
    );
  }
  return null;
}

/** The bag's free gift, like the other goals; the line opens the gift choices when there is a choice. */
function GiftGoal({
  names,
  choose,
  change,
  t,
  hasOwn,
}: {
  names: string[];
  choose: (() => void) | null;
  change: (() => void) | null;
  t: ReturnType<typeof useShopCopy>;
  hasOwn: ReturnType<typeof useShopHasOwnText>;
}) {
  const act = choose ?? change;
  return (
    <BagGoalFrame icon="gift" label={t("promo.tag.gift")}>
      <p className="m-0 font-sans text-label leading-[18px] text-[var(--ink)]">
        {!choose && names.length > 0 ? <GiftUnlockedLine t={t} hasOwn={hasOwn} names={names} /> : t("promotions.gift.waiting")}
      </p>
      {act ? (
        <button
          type="button"
          onClick={act}
          className="-mb-2 inline-flex min-h-11 cursor-pointer items-center gap-1 border-0 bg-transparent p-0 font-sans text-label font-semibold text-copper underline underline-offset-4"
        >
          {choose ? t("promotions.gift.choose") : t("promotions.gift.change")}
          <ChevronRight size={14} className="shrink-0 rtl:-scale-x-100" aria-hidden="true" />
        </button>
      ) : null}
    </BagGoalFrame>
  );
}

/**
 * "Free gift unlocked: {name}" where the page's language has that sentence; otherwise its own plain
 * sentence, whole, with the gift's name on its own line, never an Arabic name inside English (B15-2).
 */
export function GiftUnlockedLine({
  t,
  hasOwn,
  names,
}: {
  t: ReturnType<typeof useShopCopy>;
  hasOwn: ReturnType<typeof useShopHasOwnText>;
  names: string[];
}) {
  const name = names.join(", ");
  const key = firstOwnText(hasOwn, ["promotions.gift.unlockedNamed", "promotions.gift.waiting"] as const);
  if (key === "promotions.gift.unlockedNamed") {
    return <span className="min-w-0">{t(key, { name })}</span>;
  }
  return (
    <span className="min-w-0">
      {t(key)}
      <span className="block font-normal text-[var(--ink-2)]" data-gift-name="">
        {name}
      </span>
    </span>
  );
}
