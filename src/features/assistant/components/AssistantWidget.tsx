"use client";

import type { AccentClass } from "./accentClass";
import { containWheel } from "./containWheel";
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type MouseEvent } from "react";
import { useBrand } from "@/lib/storefront/StorefrontHostProvider";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCartStore } from "@/stores/useCartStore";
import { ApiClientError, isAbortError } from "@/lib/api/apiError";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import { useProductDisplayPrice } from "@/features/promotions/hooks/useProductDisplayPrice";
import { useAddCatalogProduct } from "@/features/cart/hooks/useAddCatalogProduct";
import type { CartAddOutcome } from "@/features/cart/api/optimisticCart";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { offerLineForCard } from "@/features/promotions/types/discovery";
import { OfferLineMark } from "@/features/promotions/components/OfferLineMark";
import { AssistantCopyProvider, chatWordingLocale, useAssistantCopy, useChatTranslator } from "@/features/assistant/assistantCopy";
import { toLocale } from "@/lib/i18n/locales";
import { withoutBidiIsolates } from "@/lib/i18n/messages";
import {
  clearAssistantHistory,
  fetchAssistantHistory,
  sendAssistantHandoff,
  sendAssistantMessageStreamed,
  assistantMemoryApi,
  type AssistantMemoryApi,
  type AssistantMemoryConsent,
  assistantReturnFlowApi,
  type AssistantHandoffInput,
  type AssistantReturnFlowApi,
  type AssistantSendInput,
} from "../api/assistant.service";
import { forgetGuestId } from "../api/assistantGuest";
import { AfterSalesCards } from "./AfterSalesCards";
import { AssistantAvatar, SuggestionIcon } from "./AssistantAvatar";
import { ReplyText } from "./ReplyText";
import { ComparisonTable } from "./ComparisonTable";
import { OfferCards } from "./OfferCards";
import { WritingText } from "./WritingText";
// Per brand (@brand-ui/client): Swiss Arabian's Outfit, or Sapil's own page font.
import { assistantFontStyle } from "@brand-ui/client";
import { hiddenContentBelow, jumpTarget, topInList } from "../lib/chatScroll";
import { AssistantReturnFlow } from "./AssistantReturnFlow";
import { GuestReturnForm, type GuestReturnValues } from "./GuestReturnForm";
import type {
  AssistantCardSize,
  AssistantAction,
  AssistantBubble,
  AssistantCard,
  AssistantChatResponse,
  AssistantFlowAction,
  AssistantFlowView,
  AssistantHistory,
} from "../types";
import { readMarkdown, readSellingMoney, type Markdown } from "@/features/catalog/utils/priceSummary";
import { CardFactsLine } from "@/features/catalog/components/CardFactsLine";
import type { CardBottlesChoice } from "@/features/catalog/hooks/useCardBottles";
import type { ProductSummary } from "@/features/catalog/types/product";
import { CardScent } from "@/features/home/components/landing/CardScent";
import { CardCorner } from "@/features/catalog/components/CardCorner";
import { DisplayPriceText } from "@/features/catalog/components/MarkdownPrice";
import {
  cardAddButton,
  cardAddCheck,
  cardAddPlus,
  cardAddSlot,
  cardImg,
  cardImgSwap,
  cardLink,
  cardMedia,
  cardMediaLink,
  cardMediaLinkSwap,
  cardMediaSwap,
  cardName,
  cardOfferLine,
  cardPrice,
  cardTextNoScent,
  cardStockChip,
  cardTagStack,
  gridCard,
  withHoverPicture,
  photoCorner,
} from "@/styles/productCard";
import { usePathname } from "next/navigation";
import { ChatBag } from "./ChatBag";
import { ChatBagNext } from "./ChatBagNext";
import { displayProductName } from "./productName";
import { ChatStockAlert } from "./ChatStockAlert";
import { AssistantLauncherButton } from "./AssistantLauncher";
import { AssistantPanelFrame } from "./AssistantPanelFrame";
import { closeOnEscape } from "./chatPanelKeys";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { BusyLabel } from "@/components/ui/BusyContent";
import { SizedImage } from "@/components/ui/SizedImage";

/** The product page the shopper is on ("/products/<handle>", with or without a language prefix). */
function productSlugFrom(pathname: string | null): string | null {
  const match = /\/products\/([a-z0-9][a-z0-9-]*)\/?$/i.exec(pathname ?? "");
  return match ? match[1] : null;
}

type Props = {
  zoneCode: string;
  locale: string;
  /** Replaceable in tests. */
  send?: (input: AssistantSendInput) => Promise<AssistantChatResponse>;
  loadHistory?: (zoneCode: string, locale?: string) => Promise<AssistantHistory>;
  clearHistory?: (zoneCode: string) => Promise<void>;
  handoff?: (input: AssistantHandoffInput) => Promise<{ ticketNumber: string }>;
  /** The return the customer works through in the chat. Replaceable in tests. */
  returnFlow?: AssistantReturnFlowApi;
  /**
   * How many times the page asked to open the chat (a pop-up's "chat with us"): each new ask opens the
   * window again, also after the shopper closed it (UAE-G248). The first is `openOnStart`.
   */
  openAsks?: number;
  /**
   * Adds a product to the bag through the shop's normal cart. Resolves how it ended (UAE-G248): ADDED,
   * REFUSED (this product cannot be ordered now) or FAILED (it could not be done now); true and false
   * mean ADDED and REFUSED.
   */
  addToBag?: (product: {
    slug: string;
    name: string;
    imageUrl?: string;
    price?: number;
  }) => Promise<boolean | CartAddOutcome>;
  /** The shop's categories with photos, shown as tiles under the greeting (2 to 4). */
  browse?: AssistantBrowseTile[];
  /** Whether the chat may remember a signed-in customer's taste. */
  memory?: AssistantMemoryApi;
  /**
   * Open the chat as soon as it is on screen: the shopper pressed the light launcher (or a pop-up's
   * "chat with us") and this code was loaded for that (UAE-G377).
   */
  openOnStart?: boolean;
  /** Called once the chat opened by `openOnStart`. */
  onStarted?: () => void;
};

/** A category tile of the welcome: the shop's own menu entry and its photo. */
export type AssistantBrowseTile = { label: string; image: string; href: string };

/** The greeting's photo tiles: tapping one asks for that category in the chat. */
function BrowseTiles({ tiles, disabled, onAsk }: { tiles: AssistantBrowseTile[]; disabled: boolean; onAsk: (label: string) => void }) {
  const copy = useAssistantCopy();
  return (
    <div data-assistant-browse>
      <p className="m-0 mb-1.5 px-0.5 text-caption font-semibold uppercase tracking-[0.08em] opacity-60">{copy("assistant.browseTitle")}</p>
      <div className="grid grid-cols-2 gap-2">
        {tiles.map((tile) => (
          <button
            key={tile.href}
            type="button"
            disabled={disabled}
            onClick={() => onAsk(tile.label)}
            className="group relative aspect-[4/3] cursor-pointer overflow-hidden rounded-xl bg-[#f3ece1] text-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black/40 disabled:cursor-default disabled:opacity-60"
          >
            <SizedImage
              width={240}
              src={tile.image}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
            />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-2.5 pb-2 pt-6">
              <span dir="auto" className="line-clamp-1 text-caption font-semibold text-white">
                {tile.label}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Up to this many products are drawn as a 2 x 2 grid of cards. More (the shopper asked for "top 10")
 * are drawn as a numbered list, so a long answer stays easy to read. The server decides how many.
 */
const GRID_MAX = 4;

/** The least time the typing dots show, in milliseconds. */
const TYPING_MIN_MS = 450;

/** A bubble shows something besides its text: products, a comparison, after-sales or offer cards. */
const hasContent = (bubble: AssistantBubble) =>
  Boolean(bubble.cards?.length || bubble.comparison || bubble.afterSales || bubble.offers?.length);

/**
 * An answer that will not be finished (stopped, closed, failed): what is already shown stays as it is
 * (written text, or the draft's products with no text yet), and a bubble with nothing to show goes, so
 * no dots are left turning and no empty bubble stays.
 */
const settleDrafts = (bubbles: AssistantBubble[]): AssistantBubble[] =>
  bubbles.flatMap((b) => (!b.drafting ? [b] : b.text || hasContent(b) ? [{ ...b, drafting: false }] : []));

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Our own policy and page paths: the only paths a button may open. */
/**
 * Shop pages a reply's button may open: published policies and pages, the subscription plans, order
 * tracking, the store finder, and the shopper's own sign-in help and account pages. Anything else from the backend is
 * not shown.
 */
const OWN_PAGE =
  /^\/(?:(?:policies|pages)\/[a-z0-9][a-z0-9-]*|offers\/[a-z0-9][a-z0-9_%-]*|subscriptions(?:\/[a-z0-9][a-z0-9_-]*)?|track|store-locator(?:\/[a-z0-9-]+)?|cart|checkout|login|blog|forgot-password|account(?:\/(?:profile|orders|addresses|security|wishlist|reviews|payments))?)$/i;
const isOwnPagePath = (path: string) => OWN_PAGE.test(path);

type HandoffValues = { name: string; email: string; phone: string; note: string };



/** The small form shown when the shopper asks to send the chat to customer care. */
function HandoffForm({
  signedIn,
  onSend,
  onCancel,
}: {
  signedIn: boolean;
  onSend: (values: HandoffValues) => Promise<void>;
  onCancel: () => void;
}) {
  const copy = useAssistantCopy();
  const [values, setValues] = useState<HandoffValues>({ name: "", email: "", phone: "", note: "" });
  const [problem, setProblem] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const field = "w-full rounded-lg border border-black/20 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-black/50";
  const set = (key: keyof HandoffValues) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    if (!signedIn && !EMAIL.test(values.email.trim())) {
      setProblem(copy("assistant.handoff.emailNeeded"));
      return;
    }
    setProblem(null);
    setSending(true);
    try {
      await onSend(values);
    } catch {
      setProblem(copy("assistant.handoff.error"));
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} data-assistant-handoff className="space-y-2 rounded-xl border border-black/10 bg-white p-3 text-xs">
      <p className="m-0 opacity-80">{copy("assistant.handoff.intro")}</p>
      {signedIn ? null : (
        <>
          <input aria-label={copy("assistant.handoff.name")} placeholder={copy("assistant.handoff.name")} value={values.name} onChange={set("name")} maxLength={120} className={field} />
          <input type="email" aria-label={copy("assistant.handoff.email")} placeholder={copy("assistant.handoff.email")} value={values.email} onChange={set("email")} maxLength={254} className={field} />
          <input type="tel" aria-label={copy("assistant.handoff.phone")} placeholder={copy("assistant.handoff.phone")} value={values.phone} onChange={set("phone")} maxLength={32} className={field} />
        </>
      )}
      <textarea aria-label={copy("assistant.handoff.note")} placeholder={copy("assistant.handoff.note")} value={values.note} onChange={set("note")} maxLength={600} rows={2} className={field} />
      {problem ? (
        <p role="alert" className="m-0 text-red-800">
          {problem}
        </p>
      ) : null}
      <div className="flex gap-2">
        <button aria-busy={Boolean(sending) || undefined} type="submit" disabled={sending} className="cursor-pointer rounded-full border border-black/20 bg-white px-3 py-1.5 hover:bg-black/5 disabled:opacity-50">
          <BusyLabel busy={Boolean(sending)} status={copy("assistant.handoff.sending")}>{copy("assistant.handoff.send")}</BusyLabel>
        </button>
        <button type="button" onClick={onCancel} disabled={sending} className="cursor-pointer rounded-full px-3 py-1.5 opacity-70 hover:bg-black/5">
          {copy("assistant.handoff.cancel")}
        </button>
      </div>
    </form>
  );
}

/** The message box grows with its text up to about five lines, with no scrollbar until it needs one. */
function fitInput(el: HTMLTextAreaElement) {
  el.style.height = "auto";
  el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  el.style.overflowY = el.scrollHeight > 120 ? "auto" : "hidden";
}

/** An answer's button that shows one offer's pieces: the one naming that offer's own title. */
function offerPiecesReply(replies: readonly string[] | undefined, title: string): string | undefined {
  if (!title) return undefined;
  return replies?.find((label) => label !== title && label.includes(title));
}

/** The answer's buttons left as chips: an offer's own "show pieces" is on its card instead. */
function chipReplies(bubble: { quickReplies?: string[]; offers?: { title: string }[]; welcome?: boolean }): string[] {
  const replies = bubble.quickReplies ?? [];
  if (bubble.welcome || !bubble.offers?.length) return replies;
  const onCards = new Set(bubble.offers.map((offer) => offerPiecesReply(replies, offer.title)).filter(Boolean));
  return replies.filter((label) => !onCards.has(label));
}

type ProductCardProps = {
  card: AssistantCard;
  /** Adds this product to the bag. Resolves false when it could not. Without it the card has no button. */
  onAdd?: (card: AssistantCard) => Promise<boolean>;
  /** Out of stock: asks for the back-in-stock email in the chat. */
  onNotify?: (card: AssistantCard) => void;
};

/** What a product card and a product row both show: photo, price, sale, stock and the Add state. */
/**
 * A product's price in the chat: this shopper's price by the one display rule (list, markdown and
 * automatic discount, D56), with what it was struck before it, in the chat's own style.
 */
function AssistantPrice({
  productId,
  priceSummary,
  showPercent,
}: {
  productId: string | null | undefined;
  priceSummary: AssistantCardSize["priceSummary"];
  /** False on a grid card: its corner shows the percentage, as on the shop's cards. */
  showPercent?: boolean;
}) {
  const price = useProductDisplayPrice(pricedProduct(productId, priceSummary));
  if (!price) return null;
  // The shop card’s own price markup: the struck price and "20% off" by the price, as on the grid.
  return <DisplayPriceText price={price} nowClassName="inline-block max-w-full" showPercent={showPercent} />;
}

/** What the one display rule needs, from a chat card's price summary. */
function pricedProduct(productId: string | null | undefined, priceSummary: AssistantCardSize["priceSummary"]) {
  const selling = readSellingMoney(priceSummary);
  return {
    id: productId ?? "",
    price: selling.price,
    currency: selling.currency,
    markdown: selling.price != null ? readMarkdown(priceSummary) : null,
  };
}

function useProductView({ card, onAdd }: ProductCardProps) {
  const [state, setState] = useState<"idle" | "adding" | "added">("idle");
  const image = resolveCatalogImageUrl(card.image);
  const hoverImage = card.hoverImage ? resolveCatalogImageUrl(card.hoverImage) : null;
  // No price without its currency: such a card shows no price and cannot be added.
  const selling = readSellingMoney(card.priceSummary);
  const price = selling.price ?? Number.NaN;
  const currency = selling.currency;
  const showPrice = Number.isFinite(price);
  // The server's markdown (UAE-G450): the same was-price and percentage as the product pages.
  const markdown = showPrice ? readMarkdown(card.priceSummary) : null;
  // Shown by the shop but not orderable now (out of stock): "Notify me" instead of Add.
  const soldOut = card.available === false;
  const canAdd = Boolean(onAdd && card.slug && showPrice && !soldOut);
  // Several sizes (each its own product): Add asks which one first.
  const sizes = card.sizes && card.sizes.length > 1 ? card.sizes : null;
  const [choosing, setChoosing] = useState(false);
  const add = async (size?: AssistantCardSize) => {
    if (!onAdd || state === "adding") return;
    if (sizes && !size) {
      setChoosing(true);
      return;
    }
    setChoosing(false);
    setState("adding");
    const target = size ? { ...card, productId: size.productId, slug: size.slug, priceSummary: size.priceSummary } : card;
    const ok = await onAdd(target);
    setState(ok ? "added" : "idle");
  };
  return { state, image, hoverImage, price, markdown, currency, showPrice, soldOut, canAdd, add, sizes, choosing, setChoosing };
}

/** The sizes of a product, each with its price; one tap adds that size. */
function SizeChooser({
  sizes,
  onPick,
  onCancel,
}: {
  sizes: AssistantCardSize[];
  onPick: (size: AssistantCardSize) => void;
  onCancel: () => void;
}) {
  const copy = useAssistantCopy();
  return (
    <div role="group" aria-label={copy("assistant.chooseSize")} data-assistant-sizes className="sa-assistant-rise flex flex-col gap-1">
      <span className="px-1 text-caption font-semibold opacity-70">{copy("assistant.chooseSize")}</span>
      {sizes.map((size) => {
        const out = size.available === false;
        return (
          <button
            key={size.productId}
            type="button"
            disabled={out}
            onClick={() => onPick(size)}
            // The size on its own line, the price under it: nothing is cut off in a narrow card.
            className="flex min-h-9 cursor-pointer flex-col items-start justify-center rounded-xl border border-brand-ink/20 bg-white px-3 py-1.5 text-start text-brand-ink transition-colors duration-200 hover:border-brand-strong hover:bg-brand-strong hover:text-white disabled:cursor-default disabled:opacity-45 disabled:hover:border-brand-ink/20 disabled:hover:bg-white disabled:hover:text-brand-ink"
          >
            <span dir="auto" className="text-caption font-semibold leading-tight">
              <bdi>{size.label}</bdi>
            </span>
            <span className="text-caption tabular-nums leading-tight opacity-75">
              {out ? copy("assistant.outOfStock") : <AssistantPrice productId={size.productId} priceSummary={size.priceSummary} />}
            </span>
          </button>
        );
      })}
      <button type="button" onClick={onCancel} className="h-6 cursor-pointer text-caption opacity-60 transition-opacity hover:opacity-100">
        {copy("assistant.cancelSize")}
      </button>
    </div>
  );
}

/** A soft bottle outline where a product has no photo yet. */
function NoPhoto({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" data-assistant-no-photo className="text-[#d9c7ae]">
      <path d="M9.5 2.5h5v3h-5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M8 5.5h8l1.5 3V19a2.5 2.5 0 0 1-2.5 2.5H9A2.5 2.5 0 0 1 6.5 19V8.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M9 12.5h6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * The live offer the shop shows on a product, in the shop's own words with its condition or code
 * ("Buy 3, 15% off"), under the price. On a grid card it is the shop card's own offer line; in a
 * ranked row, text with a tag mark. Left off when the card is on a
 * compare-at sale and the offer names a different percentage (never two percentages on a card).
 * Inside the card's link: the card opens the product.
 */
function OfferLine({ offer, markdown, card = false }: { offer: NonNullable<AssistantCard["offer"]>; markdown: Markdown | null; card?: boolean }) {
  const line = offerLineForCard({ ...offer, percent: offer.percent ?? null }, markdown);
  if (!line) return null;
  if (card) {
    // On a grid card: the shop card’s own offer line (cardOfferLine), as the collection pages show it.
    return (
      <p className={cardOfferLine} title={offer.title || undefined} data-assistant-offer-tag>
        <OfferLineMark />
        <span dir="auto">{offer.badge}</span>
      </p>
    );
  }
  return (
    <span
      data-assistant-offer-tag
      title={offer.title || undefined}
      className="flex min-w-0 items-start gap-1 text-caption font-medium leading-[1.3] text-brand-accent [&>svg]:mt-[0.15em] [&>svg]:size-[0.9em] [&>svg]:shrink-0"
    >
      <OfferLineMark />
      <span dir="auto" className="line-clamp-2">
        {offer.badge}
      </span>
    </span>
  );
}

/**
 * One product in a ranked list ("top 10"): number, small photo, name and price, and the Add (or
 * Notify me) button. More than four products read better as a list than as a long grid.
 */
function ProductRow({ card, rank, onAdd, onNotify }: ProductCardProps & { rank: number }) {
  const copy = useAssistantCopy();
  const view = useProductView({ card, onAdd });
  const inner = (
    <>
      <span className="w-5 shrink-0 text-center text-caption font-semibold tabular-nums text-brand-accent">{rank}</span>
      <span className={`relative flex size-12 shrink-0 items-center justify-center overflow-hidden ${photoCorner} bg-[#faf7f2]`}>
        {view.image ? (
          <SizedImage
            width={48}
            src={view.image}
            alt=""
            loading="lazy"
            className={`h-full w-full object-contain transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.08] ${view.soldOut ? "opacity-55" : ""}`}
          />
        ) : (
          <NoPhoto size={22} />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span dir="auto" className="line-clamp-1 text-caption font-medium leading-tight" title={card.name}>
          {displayProductName(card.name)}
        </span>
        <span className="mt-0.5 flex items-center gap-1.5 text-caption">
          {view.showPrice ? (
            <span className="font-semibold">
              <AssistantPrice productId={card.productId} priceSummary={card.priceSummary} />
            </span>
          ) : null}
          {view.soldOut ? <span className="text-caption opacity-60">{copy("assistant.outOfStock")}</span> : null}
        </span>
        {card.offer && !view.soldOut ? (
          <span className="mt-0.5 block">
            <OfferLine offer={card.offer} markdown={view.markdown} />
          </span>
        ) : null}
      </span>
    </>
  );
  const pill = "h-7 shrink-0 cursor-pointer rounded-full px-3 text-caption font-semibold transition-[background-color,color,border-color,opacity] duration-200 disabled:cursor-default";
  return (
    <li className="group rounded-xl px-1.5 py-1.5 transition-colors duration-200 hover:bg-white">
      <div className="flex items-center gap-2">
      {card.slug ? (
        <LocaleLink
          href={`/products/${card.slug}`}
          className="flex min-w-0 flex-1 items-center gap-2 text-brand-ink no-underline"
          aria-label={copy("assistant.viewProduct", { name: card.name })}
        >
          {inner}
        </LocaleLink>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-2">{inner}</div>
      )}
      {view.canAdd ? (
        <button
          type="button"
          data-assistant-add
          onClick={() => void view.add()}
          disabled={view.state === "adding"}
          className={`${pill} ${
            view.state === "added"
              ? "border border-emerald-700/30 bg-emerald-50 text-emerald-800"
              : "bg-brand-strong text-white hover:opacity-90 disabled:opacity-60"
          }`}
        >
          {copy(view.state === "adding" ? "assistant.adding" : view.state === "added" ? "assistant.addedShort" : "assistant.add")}
        </button>
      ) : view.soldOut && onNotify && card.slug ? (
        <button
          type="button"
          data-assistant-notify
          onClick={() => onNotify(card)}
          className={`${pill} border border-brand-ink/25 bg-white text-brand-ink hover:border-brand-strong hover:bg-brand-strong hover:text-white`}
        >
          {copy("stockAlert.notifyMe")}
        </button>
      ) : null}
      </div>
      {view.choosing && view.sizes ? (
        <div className="mt-1.5 ps-7">
          <SizeChooser sizes={view.sizes} onPick={(size) => void view.add(size)} onCancel={() => view.setChoosing(false)} />
        </div>
      ) : null}
    </li>
  );
}

/**
 * A product in the chat as the shop's own grid card draws it (user, 2026-12-15): the same photo
 * frame, merch-style pills (out of stock, only a few left), name, price markup (the shop's
 * DisplayPriceText: "20% off" by the price, never a photo badge) and offer line, with the round
 * Add / Notify me button on the photo. The chat keeps what only it does: a size chooser under the
 * card, its own add (which also answers in the chat) and why the product fits the request.
 */
/** A chat card never switches bottles on its face: its sizes are chosen in the chat (SizeChooser). */
const NO_BOTTLES: CardBottlesChoice = { choices: [], choose: () => {} };

/**
 * A chat card as the shop's own product card reads a product, so the two draw the same lines from
 * one code path ("EDP · Men · 100ML", the families and the stars): a change to the shop card's lines
 * shows in the chat too.
 */
function shopCardProduct(card: AssistantCard): ProductSummary {
  const selling = readSellingMoney(card.priceSummary);
  return {
    id: card.productId,
    slug: card.slug ?? "",
    title: card.name,
    price: selling.price,
    currency: selling.currency,
    formatLabel: card.formatLabel ?? null,
    targetGender: card.targetGender ?? null,
    fragranceFamilyCodes: card.fragranceFamilyCodes ?? [],
    rating: card.rating ?? null,
  };
}

function ProductCard({ card, onAdd, onNotify }: ProductCardProps) {
  const copy = useAssistantCopy();
  const { state, image, hoverImage, markdown, showPrice, soldOut, canAdd, add, sizes, choosing, setChoosing } = useProductView({
    card,
    onAdd,
  });
  const swap = Boolean(image && hoverImage && !soldOut);
  const photo = image ? (
    <SizedImage width={200} src={image} alt="" loading="lazy" className={swap ? cardImgSwap : cardImg} />
  ) : (
    <span className="flex h-full w-full items-center justify-center">
      <NoPhoto size={40} />
    </span>
  );
  return (
    <div className="flex min-w-0 flex-col text-start text-brand-ink">
      <div
        className={withHoverPicture(gridCard, swap)}
        style={swap ? ({ "--ingredients-bg": `url(${hoverImage})` } as CSSProperties) : undefined}
      >
        {card.slug ? (
          <LocaleLink className={cardLink} href={`/products/${card.slug}`} aria-label={copy("assistant.viewProduct", { name: card.name })} />
        ) : null}
        <div className={swap ? `${cardMedia} ${cardMediaSwap}` : cardMedia}>
          <span className={swap ? cardMediaLinkSwap : cardMediaLink}>{photo}</span>
        </div>
        {canAdd && !choosing ? (
          <div className={cardAddSlot}>
            <button
              type="button"
              data-assistant-add
              className={cardAddButton}
              aria-pressed={state === "added"}
              onClick={() => void add()}
              disabled={state === "adding"}
            >
              <svg className={cardAddPlus} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M10 4v12M4 10h12" />
              </svg>
              <svg className={cardAddCheck} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M4 10.5l4 4 8-9.5" />
              </svg>
              <span>{copy(state === "adding" ? "assistant.adding" : state === "added" ? "assistant.addedShort" : "assistant.add")}</span>
            </button>
          </div>
        ) : soldOut && onNotify && card.slug ? (
          <div className={cardAddSlot}>
            <button type="button" data-assistant-notify className={cardAddButton} onClick={() => onNotify(card)}>
              {copy("stockAlert.notifyMe")}
            </button>
          </div>
        ) : null}
        {/* The shop card's own line at the photo's foot: "EDP · Men · 100ML". */}
        <CardFactsLine product={shopCardProduct(card)} bottles={NO_BOTTLES} />
        <div className={cardTagStack}>
          {soldOut ? (
            <p className={cardStockChip} data-assistant-sold-out>
              <span>{copy("assistant.outOfStock")}</span>
            </p>
          ) : null}
        </div>
        {/* The shop card's corner; the chat has no wishlist heart. */}
        {showPrice ? (
          <CardCorner
            product={{ ...pricedProduct(card.productId, card.priceSummary), title: card.name }}
            heart={false}
            tagged={soldOut}
          />
        ) : null}
        <div className={showPrice ? cardTextNoScent : undefined}>
          {/* The shop card's families and stars above the name; one family, as on a narrow card. */}
          <CardScent codes={card.fragranceFamilyCodes} rating={card.rating} firstOnly />
          {/* The chat's cards are narrower than the shop's: its name one step smaller (owner, 2027-01-01). */}
          <p dir="auto" className={`${cardName} text-label!`} title={card.name}>
            {displayProductName(card.name)}
          </p>
          {showPrice ? (
            <p className={`m-0 ${cardPrice}`}>
              <AssistantPrice productId={card.productId} priceSummary={card.priceSummary} showPercent={false} />
            </p>
          ) : null}
          {card.offer && !soldOut ? <OfferLine offer={card.offer} markdown={markdown} card /> : null}
        </div>
      </div>
      {canAdd && choosing && sizes ? (
        <div className="mt-2">
          <SizeChooser sizes={sizes} onPick={(size) => void add(size)} onCancel={() => setChoosing(false)} />
        </div>
      ) : null}
    </div>
  );
}

/**
 * The shopping assistant window: a launcher button and a small chat panel. It shows what the backend
 * answers and sends what the shopper types. It decides nothing: brand, customer and answers all come
 * from the backend.
 */
export function AssistantWidget({
  zoneCode,
  locale,
  // The products show as soon as they are found; the final wording follows in the same bubble.
  send = sendAssistantMessageStreamed,
  loadHistory = fetchAssistantHistory,
  clearHistory = clearAssistantHistory,
  handoff = sendAssistantHandoff,
  returnFlow = assistantReturnFlowApi,
  addToBag: addToBagProp,
  browse,
  memory = assistantMemoryApi,
  openOnStart = false,
  openAsks,
  onStarted,
}: Props) {
  // The language the chat is held in: the page's until an answer says otherwise (UAE-G170).
  const [chatLang, setChatLang] = useState<string | null>(null);
  const pageLocale = toLocale(locale);
  const copy = useChatTranslator(chatLang, pageLocale);
  /** The page's own language, whatever language the chat is held in: a new chat starts in it. */
  const pageCopy = useChatTranslator(null, pageLocale);
  const firstName = useAuthStore((state) => state.user?.firstName?.trim() || null);
  const addCatalogProduct = useAddCatalogProduct();
  const addToBag = async (product: Parameters<NonNullable<Props["addToBag"]>>[0]): Promise<CartAddOutcome> => {
    const result = await (addToBagProp ?? ((p) => addCatalogProduct({ ...p, title: p.name })))(product);
    return result === true ? "ADDED" : result === false ? "REFUSED" : result;
  };
  const [handoffOpenFor, setHandoffOpenFor] = useState<string | null>(null);
  // The return in the chat: held by the server, this is only what to draw.
  const [flow, setFlow] = useState<AssistantFlowView | null>(null);
  const [flowBusy, setFlowBusy] = useState(false);
  const [flowProblem, setFlowProblem] = useState<string | null>(null);
  // A guest's proof of the order (number and email code): in memory only, sent with each request, never saved here.
  const [guestProof, setGuestProof] = useState<{ orderNumber: string; code: string } | null>(null);
  const [guestFormOpen, setGuestFormOpen] = useState(false);
  const [retentionDays, setRetentionDays] = useState<number | null>(null);
  const panelId = useId();
  const titleId = `${panelId}-title`;
  // Phones: the panel covers most of the screen, so it is a modal dialog (UAE-G882); wider screens
  // keep a floating panel beside the page. Same breakpoint as the panel's sm: layout.
  const phone = useMediaQuery("(max-width: 639.98px)");
  const [open, setOpen] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  // The launcher always says what it is ("Ask our AI Advisor"), and while the chat is closed a soft ring
  // glows outward from its border every 1.5 seconds (CSS, off when the device asks for less motion).
  // A pop-up rule's "chat with us" button asks the widget to open.
  useEffect(() => {
    const onOpen = () => showPanel(true);
    window.addEventListener("sa:assistant-open", onOpen);
    return () => window.removeEventListener("sa:assistant-open", onOpen);
  }, []);
  const [busy, setBusy] = useState(false);
  // Each question gets a number; "Stop" moves it on, so a late answer to a stopped question is dropped.
  const requestNo = useRef(0);
  // The answer on its way: Stop, closing the chat and leaving the page cancel its request.
  // `controller` while the request runs; `showNow` once the answer is in (the server has saved it)
  // and only the typing dots' minimum time is left: Stop then shows it at once instead of dropping
  // an answer the conversation already holds (UAE-G364).
  const inFlight = useRef<{ controller: AbortController | null; showNow: (() => void) | null }>({
    controller: null,
    showNow: null,
  });
  // Set in the same tick as a question goes out, so a second send in that frame (a double tap, Enter
  // and click) is refused; the `busy` state alone is read from the last render (UAE-G364).
  const sending = useRef(false);
  useEffect(() => {
    const holder = inFlight.current;
    return () => {
      // Leaving the page: the answer on its way is cancelled and, should it still come, dropped.
      requestNo.current += 1;
      holder.controller?.abort();
    };
  }, []);
  // Closing the chat (close button, Escape, launcher) stops the answer on its way, like Stop.
  useEffect(() => {
    if (!open) inFlight.current.controller?.abort();
  }, [open]);
  // Replies that arrived while the window was closed: shown as a badge on the launcher.
  const [unread, setUnread] = useState(0);
  const openRef = useRef(false);
  useEffect(() => {
    openRef.current = open;
  }, [open]);
  /** Opens or closes the panel. Opening reads the unread replies and ends the launcher's pulse. */
  function showPanel(next: boolean) {
    setOpen(next);
    if (next) {
      setUnread(0);
    }
  }
  const bagCount = useCartStore((s) => s.itemCount());
  const [draft, setDraft] = useState("");
  const [bubbles, setBubbles] = useState<AssistantBubble[]>([]);
  // A signed-in customer's chat is saved; a guest's is saved too, under a chat key kept in this browser.
  const [signedIn, setSignedIn] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const historyRequested = useRef(false);
  const idCounter = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);
  // The floating panel (wider screens): wheel scrolling over it never moves the page behind
  // (QA-46). On phones the panel is in the site's modal dialog, which locks the page.
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open || phone || !panelRef.current) return undefined;
    return containWheel(panelRef.current);
  }, [open, phone]);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // Up and Down in the message box step through what the shopper sent before (newest first), like a
  // terminal: `recall` is how far back they are (null: not stepping), `unsent` what they had typed.
  const recall = useRef<number | null>(null);
  const unsent = useRef("");
  // Scrolling: whether the shopper is at the end of the chat, and whether an answer arrived while
  // they were reading higher up (then the view stays put and a "New reply" button shows).
  const nearBottom = useRef(true);
  /** The shopper's message just sent: it moves to the top of the chat and its answer grows below it. */
  const sentId = useRef<string | null>(null);
  const placedId = useRef<string | null>(null);
  // A bubble the shopper asked for with a tap (the bag): brought into view, and kept there while it loads.
  const revealId = useRef<string | null>(null);
  const revealWatch = useRef<ResizeObserver | null>(null);
  /** Room under the latest exchange, so the shopper's message can sit at the top while the answer is short. */
  const tailRef = useRef<HTMLDivElement>(null);
  const [showJump, setShowJump] = useState(false);
  const [unseenReply, setUnseenReply] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);
  // The brand's accent at the page root (each brand's root-tokens.css): the widget renders outside
  // any brand subtree, so a token scoped to a brand's subtree is empty here (UAE-G247).
  const accent: AccentClass = "bg-brand-accent";
  // "Swiss Arabian Concierge" / "Sapil Concierge": the house's own name, in the chat's language when it has one.
  const brandNames = useBrand().name as Record<string, string | undefined>;
  const wordingLang = chatWordingLocale(chatLang, pageLocale).split("-")[0];
  const title = copy("assistant.titleBrand", { brand: brandNames[wordingLang] ?? brandNames.en ?? "" });

  const nextId = () => `m${(idCounter.current += 1)}`;
  const pageProductSlug = productSlugFrom(usePathname());

  /** A greeting and three ways to start; on a product page, three questions about that product. */
  const welcomeBubble = (words = copy): AssistantBubble => ({
    id: nextId(),
    role: "assistant",
    text: firstName ? words("assistant.welcomeNamed", { name: firstName }) : words("assistant.welcome"),
    welcome: true,
    quickReplies: pageProductSlug
      ? [words("assistant.quick.thisNotes"), words("assistant.quick.thisSimilar"), words("assistant.quick.suggest")]
      : [words("assistant.quick.suggest"), words("assistant.quick.bestsellers"), words("assistant.quick.track")],
  });

  // Whether a signed-in customer let the chat remember their taste. Asked once, after a product answer.
  const memoryConsent = useRef<AssistantMemoryConsent | null>(null);
  const [rememberOn, setRememberOn] = useState(false);
  const [forgetToo, setForgetToo] = useState(false);
  const answerMemory = async (bubbleId: string, consent: boolean) => {
    setBubbles((current) => current.map((b) => (b.id === bubbleId ? { ...b, memoryAsk: false } : b)));
    try {
      memoryConsent.current = await memory.set(consent);
      setRememberOn(memoryConsent.current === "GIVEN");
      say(copy(consent ? "assistant.memory.saved" : "assistant.memory.declined"));
    } catch {
      say(copy("assistant.error"), true);
    }
  };

  /** The greeting before whatever this visit already holds (a message sent while the chat was loading). */
  const withWelcomeFirst = (current: AssistantBubble[]): AssistantBubble[] => [welcomeBubble(), ...current];

  /** First time the window opens: bring back a signed-in customer's earlier chat, else greet. */
  const loadEarlierChat = async () => {
    try {
      const history = await loadHistory(zoneCode, locale);
      setSignedIn(history.signedIn);
      if (history.signedIn) {
        memory
          .status()
          .then((consent) => {
            memoryConsent.current = consent;
            setRememberOn(consent === "GIVEN");
          })
          .catch(() => undefined);
      }
      setRetentionDays(history.retentionDays ?? null);
      if (history.messages.length > 0) {
        // The window speaks the language the chat is held in (its latest answer's).
        if (history.lang) setChatLang(history.lang);
        const earlier: AssistantBubble[] = history.messages.map((m) => ({
          id: nextId(),
          role: m.role,
          text: m.text,
          ...(m.cards?.length ? { cards: m.cards } : {}),
          ...(m.comparison ? { comparison: m.comparison } : {}),
          ...(m.offers?.length ? { offers: m.offers } : {}),
        }));
        // A message sent while the earlier chat was loading (and its answer) stays, after it (G248).
        setBubbles((current) => [...earlier, ...current]);
      } else {
        setBubbles(withWelcomeFirst);
      }
    } catch {
      setBubbles(withWelcomeFirst);
    } finally {
      setLoadingHistory(false);
      setHistoryLoaded(true);
    }
  };

  /** Opens the panel; the first time, brings back the earlier chat (or greets). */
  const openPanel = () => {
    if (!historyRequested.current) {
      historyRequested.current = true;
      setLoadingHistory(true);
      void loadEarlierChat();
    }
    showPanel(true);
  };

  const toggle = () => {
    if (open) showPanel(false);
    else openPanel();
  };

  // Asked again by the page after the window is on it (a pop-up's "chat with us"): open it (UAE-G248).
  const handledAsks = useRef(openAsks ?? 0);
  useEffect(() => {
    if (openAsks === undefined || openAsks <= handledAsks.current) return;
    handledAsks.current = openAsks;
    openPanel();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new ask only
  }, [openAsks]);

  // Loaded because the shopper asked for the chat: open it now, once (UAE-G377).
  useEffect(() => {
    if (!openOnStart) return;
    openPanel();
    onStarted?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on the first render only
  }, []);

  const clearChat = async () => {
    setConfirmingClear(false);
    const forget = forgetToo && rememberOn;
    setForgetToo(false);
    try {
      await clearHistory(zoneCode);
      if (forget) {
        await memory.forget();
        memoryConsent.current = "NOT_ASKED";
        setRememberOn(false);
      }
      setFlow(null);
      // A guest's cleared chat is not theirs to come back to: the next message starts a new chat key
      // (UAE-G248).
      if (!signedIn) forgetGuestId();
      // A new chat starts in the page's own language, not the one the cleared chat was held in.
      setChatLang(null);
      setBubbles(
        forget
          ? [welcomeBubble(pageCopy), { id: nextId(), role: "assistant", text: pageCopy("assistant.memory.forgotten") }]
          : [welcomeBubble(pageCopy)],
      );
    } catch {
      setBubbles((current) => [
        ...current,
        { id: nextId(), role: "assistant", text: copy("assistant.error"), isError: true },
      ]);
    }
  };

  // When the panel closes (close button, Escape, launcher), focus goes back to the launcher, so a
  // keyboard or screen-reader user continues where they started.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      return;
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      launcherRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);
  // On a small screen the chat covers the page: a modal there (focus kept inside, the page inert and
  // still). Escape closes the chat only when pressed in it (UAE-G249).
  // What a screen reader hears: each finished answer once, not every word as it is written (UAE-G249).
  const [announcement, setAnnouncement] = useState("");

  // Keeping the view steady, as in the best chat apps (G66): the shopper's message moves to the top of the
  // chat once, and its answer (products, then the text as it is written) grows below it without moving the
  // view; "More below" shows when it runs past the bottom. Before any message of this visit (the greeting,
  // an earlier chat) the chat opens at its end. Smooth, unless the device asks for less motion.
  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof list.scrollTo !== "function") return;
    const behavior: ScrollBehavior = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ? "auto" : "smooth";
    const wanted = revealId.current;
    if (wanted) {
      revealId.current = null;
      const target = list.querySelector<HTMLElement>(`[data-bubble-id="${wanted}"]`);
      if (target) {
        revealWatch.current?.disconnect();
        const go = (how: ScrollBehavior) => list.scrollTo({ top: Math.max(0, topInList(list, target) - 12), behavior: how });
        go(behavior);
        // The bag draws its lines after it appears, so the bubble grows: stay on its top for a moment, until the
        // shopper scrolls by hand.
        if (typeof ResizeObserver === "function") {
          const watch = new ResizeObserver(() => go("auto"));
          watch.observe(target);
          revealWatch.current = watch;
          const stop = () => {
            watch.disconnect();
            list.removeEventListener("wheel", stop);
            list.removeEventListener("touchmove", stop);
          };
          list.addEventListener("wheel", stop, { once: true });
          list.addEventListener("touchmove", stop, { once: true });
          window.setTimeout(stop, 2500);
        }
        return;
      }
    }
    const sent = sentId.current;
    const row = sent ? list.querySelector<HTMLElement>(`[data-bubble-id="${sent}"]`) : null;
    if (!row) {
      // An earlier chat opens at its end; a greeting alone at its start, so it is read from the top.
      const chatted = bubbles.some((b) => b.role === "user");
      list.scrollTo({ top: chatted ? list.scrollHeight : 0, behavior });
      return;
    }
    const tail = tailRef.current;
    const rowTop = topInList(list, row);
    const room = tail ? tail.offsetHeight : 0;
    // Room so the message can reach the top while what is below it is shorter than the window.
    const below = list.scrollHeight - room - rowTop;
    if (tail) tail.style.height = `${Math.max(0, list.clientHeight - below - 12)}px`;
    if (placedId.current !== sent) {
      placedId.current = sent;
      list.scrollTo({ top: Math.max(0, rowTop - 12), behavior });
      return;
    }
    setShowJump(hiddenContentBelow(list, contentEndIn(list)) > 120);
  }, [bubbles, busy, flow]);

  // Closed and opened again: the window is drawn anew, so it goes back to the latest message, not the oldest.
  useEffect(() => {
    const list = listRef.current;
    if (!open || !list || typeof list.scrollTo !== "function" || !bubbles.some((b) => b.role === "user")) return;
    list.scrollTo({ top: Math.max(0, contentEndIn(list) - list.clientHeight), behavior: "auto" });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- when the window opens only
  }, [open]);

  useEffect(() => () => revealWatch.current?.disconnect(), []);

  /** The answer's bubble is on screen and its wording is still being written: its own dots show that. */
  const writing = busy && bubbles.some((b) => b.drafting);
  // Answers of this visit whose text is fully written out: their products and buttons are shown.
  const [writtenIds, setWrittenIds] = useState<ReadonlySet<string>>(() => new Set());
  const markWritten = useCallback((id: string) => {
    setWrittenIds((current) => (current.has(id) ? current : new Set(current).add(id)));
  }, []);

  /**
   * The end of the chat's real content: the top of the empty spacer kept under the newest answer
   * (UAE-G202: the spacer is not "more below").
   */
  const contentEndIn = (list: HTMLElement) => {
    const tail = tailRef.current;
    return tail ? topInList(list, tail) : list.scrollHeight;
  };

  /** Keeps track of where the shopper is in the chat, for the "More below" / "New reply" button. */
  const onListScroll = () => {
    const list = listRef.current;
    if (!list) return;
    const below = hiddenContentBelow(list, contentEndIn(list));
    nearBottom.current = below < 48;
    setShowJump(below > 120);
    if (below < 48) setUnseenReply(false);
  };

  const jumpToEnd = () => {
    const list = listRef.current;
    if (!list) return;
    // A waiting reply is read from its start; otherwise go to the end.
    const last = bubbles[bubbles.length - 1];
    const row = unseenReply && last ? list.querySelector<HTMLElement>(`[data-bubble-id="${last.id}"]`) : null;
    const top = jumpTarget(list, contentEndIn(list), row ? topInList(list, row) : null);
    list.scrollTo({ top, behavior: "smooth" });
    setUnseenReply(false);
  };

  const finishActions = (bubbleId: string) =>
    setBubbles((current) => current.map((b) => (b.id === bubbleId ? { ...b, actionsDone: true } : b)));

  const say = (text: string, isError = false, bagLinks = false) => {
    setBubbles((current) => [...current, { id: nextId(), role: "assistant", text, isError, bagLinks }]);
    setAnnouncement(text);
  };

  /** The back-in-stock email for a product that cannot be ordered now, as the shop's product page offers it. */
  const offerStockAlert = (card: AssistantCard, text: string) =>
    setBubbles((current) => {
      // Tapped again for the same product: the form just opened is enough.
      if (current[current.length - 1]?.stockAlertFor?.productId === card.productId) return current;
      return [...current, { id: nextId(), role: "assistant", text, stockAlertFor: card }];
    });
  const notifyMe = (card: AssistantCard) =>
    offerStockAlert(card, copy("assistant.stockAlertIntro", { name: displayProductName(card.name) }));

  /**
   * Says what was added, with the way on to the bag and checkout. Adding several products in a row
   * keeps one note at the end (about the latest one), never a stack of the same note and buttons.
   * The note waits for the cart's own answer: an item it refuses is never reported as added.
   */
  const sayAdded = (name: string | undefined, outcome: CartAddOutcome, card?: AssistantCard) => {
    if (outcome === "REFUSED" && card?.slug && name)
      // The cart refused it (out of stock, not sold here): say so, and offer the back-in-stock email.
      return offerStockAlert(card, copy("assistant.addRefused", { name: displayProductName(name) }));
    // It could not be done now (no connection, a server error): never said to be out of stock (G248).
    if (outcome !== "ADDED") return say(copy("assistant.addFailed"), true);
    const text = name ? copy("assistant.addedNamed", { name: displayProductName(name) }) : copy("assistant.added");
    setBubbles((current) => {
      const last = current[current.length - 1];
      const kept = last?.bagLinks ? current.slice(0, -1) : current;
      return [...kept, { id: nextId(), role: "assistant", text, bagLinks: true }];
    });
  };

  const flowScope = { zoneCode, locale, ...(!signedIn && guestProof ? { code: guestProof.code } : {}) };

  /** Runs one flow request: the server answers with what to draw next. A failure can be retried. */
  const runFlow = async (request: () => Promise<AssistantFlowView | null>) => {
    if (flowBusy) return;
    setFlowBusy(true);
    setFlowProblem(null);
    try {
      const next = await request();
      setFlow(next);
    } catch {
      setFlowProblem(copy("assistant.returnFlow.problem"));
      // The flow may have moved on (another tab): look again so the card shows the truth.
      try {
        const current = await returnFlow.active(flowScope);
        if (current) setFlow(current);
      } catch {
        /* the message above stays */
      }
    } finally {
      setFlowBusy(false);
    }
  };
  const startFlow = (kind: "RETURN" | "EXCHANGE", orderId?: string) =>
    flow ? undefined : void runFlow(() => returnFlow.start(flowScope, kind, orderId));
  const startGuestFlow = (values: GuestReturnValues) => {
    if (flow) return;
    const proof = { orderNumber: values.orderNumber, code: values.code };
    setGuestProof(proof);
    void runFlow(async () => {
      const view = await returnFlow.start({ zoneCode, locale, ...proof }, values.kind);
      setGuestFormOpen(false);
      return view;
    });
  };
  const stepReturn = (action: AssistantFlowAction) =>
    flow?.flowId ? void runFlow(() => returnFlow.step(flowScope, flow.flowId as string, action)) : undefined;
  const confirmReturn = (token: string) =>
    flow?.flowId ? void runFlow(() => returnFlow.confirm(flowScope, flow.flowId as string, token)) : undefined;
  const cancelReturn = () =>
    flow?.flowId ? void runFlow(() => returnFlow.cancel(flowScope, flow.flowId as string)) : undefined;

  // A signed-in customer who left in the middle of a return finds it where they stopped.
  useEffect(() => {
    if (!open || !historyLoaded || !signedIn) return;
    let cancelled = false;
    returnFlow
      .active({ zoneCode, locale })
      .then((current) => {
        if (!cancelled && current) setFlow((existing) => existing ?? current);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, historyLoaded, signedIn, zoneCode, locale]);

  /** The shopper tapped "Yes, add to bag": the add runs here, through the normal cart. */
  const confirmAdd = async (bubble: AssistantBubble, action: Extract<AssistantAction, { type: "ADD_TO_BAG" }>) => {
    finishActions(bubble.id);
    if (!action.slug) return say(copy("assistant.addFailed"), true);
    const card = bubble.cards?.find((c) => c.productId === action.productId);
    const price = Number(card?.priceSummary?.price);
    const outcome = await addToBag({
      slug: action.slug,
      name: action.name,
      imageUrl: card?.image ?? undefined,
      price: Number.isFinite(price) && price > 0 ? price : undefined,
    });
    sayAdded(action.name ?? card?.name, outcome, card);
  };

  /** The shopper tapped "Add" on a card: the shop's normal cart adds it, in this browser. */
  const addCardToBag = async (card: AssistantCard): Promise<boolean> => {
    if (!card.slug) return false;
    const price = Number(card.priceSummary?.price);
    const outcome = await addToBag({
      slug: card.slug,
      name: card.name,
      imageUrl: card.image ?? undefined,
      price: Number.isFinite(price) && price > 0 ? price : undefined,
    });
    // The chat says so too, with the way on to the bag and checkout (the header bag can be hidden by the panel).
    sayAdded(card.name, outcome, card);
    return outcome === "ADDED";
  };

  const declineAdd = (bubble: AssistantBubble) => {
    finishActions(bubble.id);
    say(copy("assistant.addDeclined"));
  };

  const sendHandoff = async (bubble: AssistantBubble, values: HandoffValues) => {
    const transcript = signedIn
      ? undefined
      : bubbles
          .filter((b) => !b.isError && b.text.trim())
          .slice(-20)
          .map((b) => ({ role: b.role, text: b.text.slice(0, 1200) }));
    const result = await handoff({
      zoneCode,
      locale,
      note: values.note.trim() || undefined,
      name: signedIn ? undefined : values.name.trim() || undefined,
      email: signedIn ? undefined : values.email.trim(),
      phone: signedIn ? undefined : values.phone.trim() || undefined,
      transcript,
    });
    setHandoffOpenFor(null);
    finishActions(bubble.id);
    say(copy("assistant.handoff.done", { ticket: result.ticketNumber }));
  };

  /** Ids of the products in the latest answer that showed any, so "the first one" can be understood. */
  const recentProductIds = (): string[] => {
    for (let i = bubbles.length - 1; i >= 0; i -= 1) {
      const cards = bubbles[i].cards;
      if (cards && cards.length > 0) return cards.map((card) => card.productId);
    }
    return [];
  };

  const submit = useCallback(
    /** `tapped`: the text is one of the chat's own buttons, not typed (answered faster, G84). */
    async (raw: string, tapped = false) => {
      // Plain text to the server: no bidi marks from the wording around a value (Arabic pages).
      const text = withoutBidiIsolates(raw).trim();
      if (!text || busy || sending.current) return;
      sending.current = true;
      setDraft("");
      if (inputRef.current) inputRef.current.style.height = "";
      recall.current = null;
      nearBottom.current = true;
      setUnseenReply(false);
      const userId = nextId();
      sentId.current = userId;
      setBubbles((current) => [
        // Buttons belong to the answer they came with; once a new message goes out they go away. An
        // old "Yes, add to bag" would add a product the conversation has moved on from, so it goes too.
        ...current.map((b) => {
          const actions = b.actions?.filter((a) => a.type !== "ADD_TO_BAG");
          return b.quickReplies || b.retry || actions?.length !== b.actions?.length
            ? { ...b, quickReplies: undefined, retry: undefined, actions }
            : b;
        }),
        { id: userId, role: "user", text },
      ]);
      setBusy(true);
      const mine = (requestNo.current += 1);
      inFlight.current.controller?.abort();
      const controller = new AbortController();
      inFlight.current.controller = controller;
      // One bubble for the answer: the products appear in it first (draft), the final wording
      // replaces the text in place, so cards (and an Add already tapped) stay where they are.
      const replyId = nextId();
      const show = (bubble: AssistantBubble) => {
        // Nothing to show yet (a policy answer before its first sentence, or after a reset): no empty
        // bubble; the "working" dots under the chat stay until there is something.
        const empty = bubble.drafting && !bubble.text && !hasContent(bubble);
        setBubbles((current) =>
          empty
            ? current.filter((b) => b.id !== replyId)
            : current.some((b) => b.id === replyId)
              ? current.map((b) => (b.id === replyId ? bubble : b))
              : [...current, bubble],
        );
      };
      const place = (response: AssistantChatResponse) =>
        show({
          id: replyId,
          role: "assistant",
          text: response.reply.text,
          cards: response.reply.cards,
          comparison: response.reply.comparison,
          afterSales: response.reply.afterSales,
          offers: response.reply.offers,
          seeAllHref: response.reply.seeAllHref,
          quickReplies: response.reply.quickReplies,
          actions: response.reply.actions,
          drafting: false,
          live: true,
        });
      // The answer so far: the draft (products; its own wording is not shown, so nothing is swapped later)
      // and the sentences of the new wording, which fill the text in; the final answer replaces both.
      let early: AssistantChatResponse["reply"] | null = null;
      let written = "";
      const redraw = () => {
        if (mine !== requestNo.current) return;
        show({
          id: replyId,
          role: "assistant",
          text: written,
          cards: early?.cards,
          comparison: early?.comparison,
          afterSales: early?.afterSales,
          offers: early?.offers,
          seeAllHref: early?.seeAllHref,
          drafting: true,
          live: true,
        });
      };
      const startedAt = Date.now();
      try {
        const result = await send({
            message: text,
            zoneCode,
            locale,
            recentProductIds: recentProductIds().length ? recentProductIds() : undefined,
            ...(pageProductSlug ? { pageProductSlug } : {}),
            ...(tapped ? { tapped: true } : {}),
            onDraft: (draftAnswer) => {
              early = draftAnswer.reply;
              redraw();
            },
            onText: (sentence) => {
              written += sentence;
              redraw();
            },
            // The sentences so far are withdrawn (the draft stays); new ones or the final answer follow.
            onReset: () => {
              written = "";
              redraw();
            },
            signal: controller.signal,
          });
        if (mine !== requestNo.current) return;
        // The answer is in and saved by the server: nothing is left to cancel.
        if (inFlight.current.controller === controller) inFlight.current.controller = null;
        // The dots stay for a moment even when the answer is quick, so the page does not flash; Stop
        // in that moment shows the answer at once.
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, Math.max(0, TYPING_MIN_MS - (Date.now() - startedAt)));
          inFlight.current.showNow = () => {
            clearTimeout(timer);
            resolve();
          };
        });
        inFlight.current.showNow = null;
        if (mine !== requestNo.current) return;
        if (!openRef.current) setUnread((n) => n + 1);
        place(result);
        setAnnouncement(result.reply.text);
        if (result.lang) setChatLang(result.lang);
        // After the first product answer, a signed-in customer is asked once whether to remember their taste.
        if (signedIn && memoryConsent.current === "NOT_ASKED" && result.reply.cards.length > 0) {
          memoryConsent.current = "DECLINED"; // asked: not again in this visit, whatever they answer
          setBubbles((current) => [...current, { id: nextId(), role: "assistant", text: copy("assistant.memory.ask"), memoryAsk: true }]);
        }
      } catch (error) {
        if (mine !== requestNo.current) return;
        if (isAbortError(error)) {
          // Cancelled (the chat was closed): not a failure. What was written stays, as with Stop.
          setBubbles(settleDrafts);
          say(copy("assistant.stopped"));
          return;
        }
        const tooMany = error instanceof ApiClientError && error.status === 429;
        setBubbles((current) => [
          ...settleDrafts(current),
          {
            id: nextId(),
            role: "assistant",
            text: copy(tooMany ? "assistant.tooMany" : "assistant.error"),
            isError: true,
            // The message is not lost: one tap sends it again.
            retry: { text, tapped },
          },
        ]);
        setAnnouncement(copy(tooMany ? "assistant.tooMany" : "assistant.error"));
      } finally {
        if (inFlight.current.controller === controller) inFlight.current.controller = null;
        if (mine === requestNo.current) {
          sending.current = false;
          setBusy(false);
          inputRef.current?.focus();
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recentProductIds only reads `bubbles`
    [busy, copy, locale, send, zoneCode, bubbles, signedIn, pageProductSlug],
  );

  /**
   * "Stop": the request is aborted (the server stops the answer and does not save it); what is already
   * shown stays and an empty draft goes (settleDrafts), and the shopper can ask again at once.
   */
  const stopAnswer = () => {
    if (inFlight.current.showNow) {
      // The answer is already saved: show it now, never drop it.
      inFlight.current.showNow();
      return;
    }
    requestNo.current += 1;
    sending.current = false;
    inFlight.current.controller?.abort();
    inFlight.current.controller = null;
    setBubbles(settleDrafts);
    setBusy(false);
    say(copy("assistant.stopped"));
    inputRef.current?.focus();
  };

  /**
   * The bag icon in the header: the shopper's bag, drawn in the chat. The bag is live (it follows the cart), so
   * it is shown once: tapping again brings that one down to the latest message instead of adding another.
   */
  const showBag = () => {
    const id = nextId();
    revealId.current = id;
    setBubbles((current) => [
      ...current.filter((b) => !b.actions?.some((a) => a.type === "SHOW_BAG")),
      { id, role: "assistant", text: copy("assistant.bag.title"), actions: [{ type: "SHOW_BAG" }] },
    ]);
  };

  /**
   * On a phone the chat covers the page, so a link that leaves it (the bag, checkout, a product, a policy) closes it:
   * the shopper arrives on the page, not behind the chat. Links to other sites, new tabs, downloads, mail and
   * phone links, in-page anchors and clicks with a modifier key stay as they are. The link itself does the
   * navigating; this only closes the chat.
   */
  const closeWhenLeaving = (event: MouseEvent<HTMLElement>) => {
    if (!phone || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as HTMLElement).closest?.("a[href]") as HTMLAnchorElement | null;
    if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
    const href = link.getAttribute("href") ?? "";
    if (href.startsWith("#") || !/^https?:$/.test(link.protocol) || link.origin !== window.location.origin) return;
    setOpen(false);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submit(draft);
  };

  return (
    <AssistantCopyProvider translator={copy}>
      {open ? (
        <AssistantPanelFrame modal={phone} onClose={() => setOpen(false)} labelledBy={titleId} initialFocus={inputRef}>
        <section
          ref={panelRef}
          id={panelId}
          // Inside the modal frame the <dialog> is the dialog; on its own the panel is a non-modal one.
          role={phone ? undefined : "dialog"}
          aria-labelledby={phone ? undefined : titleId}
          onKeyDown={phone ? undefined : closeOnEscape(() => setOpen(false))}
          onClick={closeWhenLeaving}
          data-assistant-panel
          // Above the fixed site header (z-200), below on-site pop-ups (z-210/220).
          className={`fixed inset-x-0 bottom-0 z-[205] flex h-[88dvh] flex-col overflow-hidden rounded-t-[1.25rem] border border-black/[0.08] bg-cream text-brand-ink shadow-[0_30px_80px_-20px_rgba(40,20,10,0.35)] sm:inset-x-auto sm:bottom-[calc(4.75rem+var(--sa-bottom-bar,0px)+var(--sa-campaign-bar,0px))] sm:end-4 sm:h-[min(calc(100dvh-11rem),46rem)] sm:w-[26rem] sm:rounded-[1.25rem] sa-assistant-pop sa-assistant-font`}
          // Nothing heavier than medium in the chat (owner's rule, app/globals.css; Sapil keeps its own).
          data-weight-cap=""
          style={assistantFontStyle as CSSProperties}
        >
          {/* The one live region: the finished answer, once (the list itself is not live). */}
          <p className="sr-only" role="status" aria-live="polite" aria-atomic="true" data-assistant-live>
            {announcement ? `${title}: ${announcement}` : ""}
          </p>
          {/* A light header in the house's colours: the mark, the name, a quiet status. No heavy colour block. */}
          <header className="relative flex items-center gap-3 border-b border-black/[0.07] bg-white px-4 py-3">
            <span className={`absolute inset-x-0 top-0 h-[3px] ${accent}`} aria-hidden="true" />
            <AssistantAvatar size={38} accent={accent} online />
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="m-0 line-clamp-2 text-label font-semibold leading-tight">{title}</h2>
              <p className="m-0 mt-0.5 truncate text-caption leading-tight text-brand-ink/55">{copy("assistant.status")}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {/* The bag, one tap away inside the chat (Kayali-style), with how many items are in it. */}
              <button
                type="button"
                onClick={showBag}
                aria-label={copy("assistant.bag.open", { count: String(bagCount) })}
                title={copy("assistant.bag.open", { count: String(bagCount) })}
                data-assistant-bag-button
                className="relative flex size-8 cursor-pointer items-center justify-center rounded-full text-brand-ink/70 transition hover:bg-black/[0.05] hover:text-brand-ink"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M5.5 8.5h13l-.9 10.2a1.5 1.5 0 0 1-1.5 1.3H7.9a1.5 1.5 0 0 1-1.5-1.3L5.5 8.5Z M9 10.5V7.5a3 3 0 0 1 6 0v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {bagCount > 0 ? (
                  <span className="absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-accent px-1 text-caption font-bold text-white">
                    {bagCount > 9 ? "9+" : bagCount}
                  </span>
                ) : null}
              </button>
              {bubbles.some((bubble) => bubble.role === "user") ? (
                <button
                  type="button"
                  onClick={() => setConfirmingClear(true)}
                  aria-label={copy("assistant.clear")}
                  title={copy("assistant.clear")}
                  className="flex size-8 cursor-pointer items-center justify-center rounded-full text-brand-ink/60 transition hover:bg-black/[0.05] hover:text-brand-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-black/40"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={copy("assistant.close")}
                className="flex size-8 cursor-pointer items-center justify-center rounded-full text-brand-ink/60 transition hover:bg-black/[0.05] hover:text-brand-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-black/40"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </header>

          {confirmingClear ? (
            <div role="alertdialog" aria-label={copy("assistant.clear")} data-assistant-clear-confirm className="flex flex-wrap items-center gap-2 border-b border-black/10 bg-amber-50 px-4 py-2 text-xs">
              <p className="m-0 min-w-0 flex-1">{copy("assistant.clearConfirm")}</p>
              {rememberOn ? (
                <label className="flex w-full cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={forgetToo} onChange={(event) => setForgetToo(event.target.checked)} />
                  {copy("assistant.memory.forgetToo")}
                </label>
              ) : null}
              <button type="button" onClick={() => void clearChat()} className={`cursor-pointer rounded-full px-3 py-1 font-medium text-white ${accent}`}>
                {copy("assistant.clearConfirmYes")}
              </button>
              <button type="button" onClick={() => setConfirmingClear(false)} className="cursor-pointer rounded-full border border-black/20 bg-white px-3 py-1 hover:bg-black/5">
                {copy("assistant.handoff.cancel")}
              </button>
            </div>
          ) : null}

          <div ref={listRef} onScroll={onListScroll} className="sa-quiet-scroll flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 pb-5 pt-4 text-label leading-[1.6]">
            {/* The guest note scrolls with the chat (it used to sit on top as a banner). */}
            {historyLoaded && !signedIn ? (
              <p className="m-0 text-center text-caption leading-snug text-brand-ink/50" data-assistant-guest-note>
                {retentionDays ? copy("assistant.guestNoteSaved", { days: retentionDays }) : copy("assistant.guestNote")}
              </p>
            ) : null}
            {bubbles.map((bubble, index) => {
              // The mark shows once at the start of each run of assistant messages, not beside every reply.
              const firstOfGroup = bubble.role === "assistant" && bubbles[index - 1]?.role !== "assistant";
              // The text first, then what goes with it: an answer of this visit shows its products,
              // tables and buttons once its text is written out, never before it.
              const ready = !bubble.live || writtenIds.has(bubble.id);
              return (
              <div
                key={bubble.id}
                data-bubble-id={bubble.id}
                className={
                  bubble.role === "user"
                    ? "sa-assistant-rise flex justify-end"
                    : `sa-assistant-rise flex items-start justify-start gap-2.5 ${firstOfGroup ? "" : "-mt-2"}`
                }
              >
                {bubble.role === "assistant" ? (
                  firstOfGroup ? (
                    <AssistantAvatar size={26} accent={accent} />
                  ) : (
                    <span className="w-[26px] shrink-0" aria-hidden="true" />
                  )
                ) : null}
                <div className={bubble.role === "user" ? "max-w-[82%] space-y-2.5" : "min-w-0 flex-1 space-y-3"}>
                  <div
                    data-bubble={bubble.role}
                    // Each message follows its own text: an Arabic reply reads right to left on an English page.
                    dir="auto"
                    className={
                      bubble.role === "user"
                        ? "sa-assistant-text rounded-[1.15rem] rounded-ee-md bg-brand-strong px-4 py-2.5 text-white"
                        : bubble.isError
                          ? "sa-assistant-text rounded-xl border-s-2 border-red-700 bg-red-50 px-3 py-2 text-red-900"
                          : // Replies read as open text, like a note from the advisor, not as a boxed form.
                            "sa-assistant-text pt-0.5"
                    }
                    data-drafting={bubble.drafting ? "" : undefined}
                  >
                    {bubble.drafting && !bubble.text ? (
                      // The wording is being written: dots where its first sentence will appear.
                      <span className="inline-flex gap-1 py-1.5" aria-hidden="true" data-assistant-writing>
                        {[0, 150, 300].map((delay) => (
                          <i
                            key={delay}
                            className="size-1.5 animate-bounce rounded-full bg-brand-accent/70"
                            style={{ animationDelay: `${delay}ms` }}
                          />
                        ))}
                      </span>
                    ) : bubble.role === "assistant" ? (
                      // Written out word by word as it arrives; product names of its cards in bold.
                      <WritingText
                        text={bubble.text}
                        writing={Boolean(bubble.drafting)}
                        onWritten={bubble.live ? () => markWritten(bubble.id) : undefined}
                        names={bubble.cards?.flatMap((c) => [c.name, displayProductName(c.name)])}
                      />
                    ) : (
                      <ReplyText text={bubble.text} />
                    )}
                  </div>
                  {ready ? (
                    <>
                    {bubble.stockAlertFor ? <ChatStockAlert card={bubble.stockAlertFor} zoneCode={zoneCode} /> : null}
                    {bubble.memoryAsk ? (
                      <div className="flex flex-wrap gap-2" data-assistant-memory-ask>
                        <button
                          type="button"
                          onClick={() => void answerMemory(bubble.id, true)}
                          className="cursor-pointer rounded-full bg-brand-strong px-4 py-2 text-caption font-semibold text-white transition hover:opacity-90"
                        >
                          {copy("assistant.memory.yes")}
                        </button>
                        <button
                          type="button"
                          onClick={() => void answerMemory(bubble.id, false)}
                          className="cursor-pointer rounded-full border border-black/15 bg-white px-4 py-2 text-caption font-semibold text-brand-ink transition hover:border-black/35"
                        >
                          {copy("assistant.memory.no")}
                        </button>
                      </div>
                    ) : null}
                    {bubble.afterSales ? (
                      <AfterSalesCards view={bubble.afterSales} accent={accent} onStart={flow || flowBusy ? undefined : startFlow} />
                    ) : null}
                    {bubble.offers?.length ? (
                      <OfferCards
                        offers={bubble.offers}
                        accent={accent}
                        // Each offer's "Show pieces for <its title>" goes on its own card (owner, 2027-01-01).
                        piecesFor={(offer) => {
                          const label = offerPiecesReply(bubble.quickReplies, offer.title);
                          return label ? { label, onAsk: () => void submit(label, true), disabled: busy } : undefined;
                        }}
                      />
                    ) : null}
                    {bubble.cards && bubble.cards.length > GRID_MAX ? (
                      <ol className="m-0 list-none divide-y divide-black/[0.06] rounded-2xl border border-black/[0.07] bg-[#fcfaf6] p-1.5" data-assistant-cards data-assistant-ranked>
                        {bubble.cards.map((card, index) => (
                          <ProductRow key={card.productId} card={card} rank={index + 1} onAdd={addCardToBag} onNotify={notifyMe} />
                        ))}
                      </ol>
                    ) : null}
                    {bubble.cards && bubble.cards.length > GRID_MAX && bubble.seeAllHref ? (
                      <LocaleLink
                        href={bubble.seeAllHref}
                        data-assistant-see-all
                        className="flex items-center justify-center rounded-full border border-black/15 bg-white py-2 text-center text-caption font-semibold text-brand-ink no-underline transition hover:border-black/35"
                      >
                        {copy("assistant.seeAll")}
                      </LocaleLink>
                    ) : null}
                    {bubble.cards && bubble.cards.length > 0 && bubble.cards.length <= GRID_MAX ? (
                      <div className="grid grid-cols-2 gap-2" data-assistant-cards>
                        {bubble.cards.map((card) => (
                          <ProductCard key={card.productId} card={card} onAdd={addCardToBag} onNotify={notifyMe} />
                        ))}
                        {bubble.seeAllHref ? (
                          <LocaleLink
                            href={bubble.seeAllHref}
                            data-assistant-see-all
                            className="col-span-2 flex items-center justify-center rounded-full border border-black/15 bg-white py-2 text-center text-caption font-semibold text-brand-ink no-underline transition hover:border-black/35"
                          >
                            {copy("assistant.seeAll")}
                          </LocaleLink>
                        ) : null}
                      </div>
                    ) : null}
                    {bubble.comparison && bubble.cards?.length === 2 ? <ComparisonTable comparison={bubble.comparison} /> : null}
                    {bubble.actions && bubble.actions.length > 0 && !bubble.actionsDone
                      ? bubble.actions.map((action) =>
                          action.type === "ADD_TO_BAG" ? (
                            <div key={`add-${action.productId}`} className="flex flex-wrap gap-2" data-assistant-confirm>
                              <button
                                type="button"
                                onClick={() => void confirmAdd(bubble, action)}
                                className="cursor-pointer rounded-full bg-brand-strong px-4 py-2 text-caption font-semibold text-white transition hover:opacity-90"
                              >
                                {action.confirmLabel}
                              </button>
                              <button
                                type="button"
                                onClick={() => declineAdd(bubble)}
                                className="cursor-pointer rounded-full border border-black/15 bg-white px-4 py-2 text-caption font-medium hover:border-black/35"
                              >
                                {action.cancelLabel}
                              </button>
                            </div>
                          ) : action.type === "HANDOFF" ? (
                            handoffOpenFor === bubble.id ? (
                              <HandoffForm
                                key="handoff-form"
                                signedIn={signedIn}
                                onSend={(values) => sendHandoff(bubble, values)}
                                onCancel={() => setHandoffOpenFor(null)}
                              />
                            ) : (
                              <button
                                key="handoff-button"
                                type="button"
                                data-assistant-handoff-button
                                onClick={() => setHandoffOpenFor(bubble.id)}
                                className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-full border border-black/15 bg-white px-4 py-2 text-caption font-semibold text-brand-ink transition hover:border-black/35"
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                  <path d="M4 5h16v10H9l-4 3v-3H4z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                                </svg>
                                {action.label}
                              </button>
                            )
                          ) : action.type === "GUEST_RETURN" ? (
                            // Only a guest sees it; a signed-in customer starts from their own order cards.
                            signedIn ? null : (
                              <button
                                key="guest-return-button"
                                type="button"
                                data-assistant-guest-return-action
                                disabled={Boolean(flow) || flowBusy}
                                onClick={() => setGuestFormOpen(true)}
                                className={`w-fit cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-50 ${accent}`}
                              >
                                {action.label}
                              </button>
                            )
                          ) : action.type === "OPEN_PAGE" ? (
                            // Only our own policy and page paths become a button, whatever the server sends.
                            isOwnPagePath(action.path) ? (
                              <LocaleLink
                                key={`page-${action.path}`}
                                href={action.path}
                                data-assistant-open-page
                                className="inline-flex w-fit items-center gap-1.5 text-caption font-semibold text-brand-accent underline decoration-brand-accent/30 underline-offset-4 transition hover:decoration-brand-accent"
                              >
                                {action.label}
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="rtl:-scale-x-100">
                                  <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              </LocaleLink>
                            ) : null
                          ) : action.type === "SHOW_BAG" ? (
                            <ChatBag key="bag" accent={accent} />
                          ) : // An action type this website does not know (a newer server): drawn as nothing, never as a hand-off button.
                          null,
                        )
                      : null}
                    {bubble.welcome && browse && browse.length >= 2 && !pageProductSlug ? (
                      <BrowseTiles tiles={browse} disabled={busy} onAsk={(label) => void submit(copy("assistant.browseAsk", { label }), true)} />
                    ) : null}
                    {chipReplies(bubble).length > 0 ? (
                      bubble.welcome ? (
                        <div className="overflow-hidden rounded-2xl border border-black/[0.08] bg-white" data-assistant-suggestions>
                          {chipReplies(bubble).map((label, index) => (
                            <button
                              key={label}
                              type="button"
                              disabled={busy}
                              onClick={() => void submit(label, true)}
                              className="group flex w-full cursor-pointer items-center gap-3 border-b border-black/[0.06] px-3.5 py-3 text-start text-label font-medium text-brand-ink transition last:border-b-0 hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black/40 disabled:opacity-50"
                            >
                              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-cream text-brand-accent transition group-hover:bg-white">
                                <SuggestionIcon index={index} />
                              </span>
                              <span className="min-w-0 flex-1">{label}</span>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0 opacity-40 rtl:-scale-x-100">
                                <path d="m9 6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1.5" data-assistant-chips>
                          {chipReplies(bubble).map((label) => (
                            <button
                              key={label}
                              type="button"
                              disabled={busy}
                              onClick={() => void submit(label, true)}
                              className="max-w-full cursor-pointer truncate rounded-full border border-black/[0.12] bg-white px-2.5 py-1 text-caption font-medium text-brand-ink transition hover:border-brand-strong hover:bg-brand-strong hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-black/40 disabled:opacity-50"
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      )
                    ) : null}
                    </>
                  ) : null}
                  {bubble.retry ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => bubble.retry && void submit(bubble.retry.text, bubble.retry.tapped)}
                      data-assistant-retry
                      className="cursor-pointer rounded-full border border-black/15 bg-white px-4 py-2 text-caption font-semibold text-brand-ink transition hover:border-black/35 disabled:opacity-50"
                    >
                      {copy("assistant.retry")}
                    </button>
                  ) : null}
                  {bubble.bagLinks ? <ChatBagNext accent={accent} /> : null}
                  {bubble.bagLinks ? (
                    <div className="flex flex-wrap gap-2" data-assistant-bag-links>
                      <LocaleLink href="/cart" className="rounded-full bg-brand-strong px-4 py-2 text-caption font-semibold text-white no-underline transition hover:opacity-90">
                        {copy("assistant.viewBag")}
                      </LocaleLink>
                      <LocaleLink href="/checkout" className="rounded-full border border-black/15 bg-white px-4 py-2 text-caption font-semibold text-brand-ink no-underline transition hover:border-black/35">
                        {copy("assistant.checkout")}
                      </LocaleLink>
                    </div>
                  ) : null}
                </div>
              </div>
              );
            })}
            {!signedIn && guestFormOpen && !flow ? (
              <div className="sa-assistant-rise flex items-start gap-2">
                <AssistantAvatar size={26} accent={accent} />
                <div className="min-w-0 flex-1">
                  <GuestReturnForm busy={flowBusy} onStart={startGuestFlow} onCancel={() => setGuestFormOpen(false)} />
                </div>
              </div>
            ) : null}
            {flow ? (
              <div className="sa-assistant-rise flex items-start gap-2">
                <AssistantAvatar size={26} accent={accent} />
                <div className="min-w-0 flex-1">
                  <AssistantReturnFlow
                    view={flow}
                    busy={flowBusy}
                    problem={flowProblem}
                    locale={locale}
                    accent={accent}
                    onStep={stepReturn}
                    onConfirm={confirmReturn}
                    onCancel={cancelReturn}
                    onClose={() => {
                      setFlow(null);
                      setFlowProblem(null);
                    }}
                  />
                </div>
              </div>
            ) : null}
            {busy || loadingHistory ? (
              <div className="flex items-center gap-2.5" role="status">
                {bubbles[bubbles.length - 1]?.role === "assistant" ? (
                  <span className="w-[26px] shrink-0" aria-hidden="true" />
                ) : (
                  <AssistantAvatar size={26} accent={accent} />
                )}
                <div className="inline-flex items-center gap-2.5 rounded-full bg-white py-2 pe-2 ps-3.5 ring-1 ring-black/[0.06]">
                  <span className="sr-only">{copy("assistant.typing")}</span>
                  {busy && !writing ? (
                    <span className="whitespace-nowrap text-caption text-brand-ink/65" aria-hidden="true">
                      {copy("assistant.working")}
                    </span>
                  ) : null}
                  {!writing ? (
                    <span className="inline-flex gap-1" aria-hidden="true">
                      {[0, 150, 300].map((delay) => (
                        <i
                          key={delay}
                          className="size-1.5 animate-bounce rounded-full bg-brand-accent/70"
                          style={{ animationDelay: `${delay}ms` }}
                        />
                      ))}
                    </span>
                  ) : null}
                  {busy ? (
                    <button
                      type="button"
                      onClick={stopAnswer}
                      data-assistant-stop
                      className="cursor-pointer rounded-full border border-black/15 px-2.5 py-0.5 text-caption font-semibold text-brand-ink/80 transition hover:border-black/35 hover:text-brand-ink"
                    >
                      {copy("assistant.stop")}
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
            <div ref={tailRef} aria-hidden="true" data-assistant-tail />
          </div>

          {/* Its own strip above the message box, never over a card's price (UAE-G202). */}
          {showJump ? (
            <div className="flex justify-center bg-cream px-3 pt-2" data-assistant-jump-bar>
              <button
                type="button"
                onClick={jumpToEnd}
                data-assistant-jump
                className={`flex w-fit cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-caption font-semibold shadow-[0_6px_18px_-6px_rgba(0,0,0,0.35)] ${unseenReply ? "bg-brand-strong text-white" : "bg-white text-brand-ink ring-1 ring-black/10"}`}
              >
                {copy(unseenReply ? "assistant.newReply" : "assistant.moreBelow")}
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M12 5v14M6 13l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          ) : null}

          <form onSubmit={onSubmit} className="bg-cream px-3 pb-3 pt-2">
            <div className="relative">
              {/* Grows with the message up to about five lines; Enter sends, Shift+Enter starts a new line. */}
              <textarea
                ref={inputRef}
                value={draft}
                rows={1}
                onChange={(event) => {
                  setDraft(event.target.value);
                  recall.current = null;
                  fitInput(event.target);
                }}
                onKeyDown={(event) => {
                  if ((event.key === "ArrowUp" || event.key === "ArrowDown") && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey && !event.nativeEvent.isComposing) {
                    const el = event.currentTarget;
                    const up = event.key === "ArrowUp";
                    // Only from the first line (Up) or the last line (Down), so moving inside a long message still works.
                    const onEdge = up ? !el.value.slice(0, el.selectionStart).includes("\n") : !el.value.slice(el.selectionEnd).includes("\n");
                    const sent = bubbles.filter((bubble) => bubble.role === "user" && bubble.text.trim()).map((bubble) => bubble.text);
                    if (!onEdge || sent.length === 0 || (!up && recall.current === null)) return;
                    const at = recall.current;
                    const next = up ? Math.min((at ?? -1) + 1, sent.length - 1) : (at ?? 0) - 1;
                    if (at === null) unsent.current = draft;
                    if (next === at) return;
                    event.preventDefault();
                    recall.current = next < 0 ? null : next;
                    const value = next < 0 ? unsent.current : sent[sent.length - 1 - next];
                    setDraft(value);
                    window.requestAnimationFrame(() => {
                      fitInput(el);
                      el.setSelectionRange(value.length, value.length);
                    });
                    return;
                  }
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    void submit(draft);
                    event.currentTarget.style.height = "";
                  }
                }}
                maxLength={1000}
                aria-label={copy("assistant.inputLabel")}
                placeholder={copy("assistant.placeholder")}
                className="sa-assistant-text sa-quiet-scroll block max-h-[120px] min-h-12 w-full overflow-y-hidden min-w-0 resize-none rounded-3xl border border-black/[0.1] bg-white py-3 ps-4 pe-14 text-body-sm leading-6 shadow-[0_2px_10px_-6px_rgba(0,0,0,0.25)] outline-none transition placeholder:text-brand-ink/40 placeholder:overflow-hidden placeholder:text-ellipsis placeholder:whitespace-nowrap focus:border-black/30 focus:shadow-[0_4px_16px_-8px_rgba(0,0,0,0.3)]"
              />
              <button
                type="submit"
                disabled={busy || draft.trim().length === 0}
                aria-label={copy("assistant.send")}
                title={copy("assistant.send")}
                className="absolute end-2 bottom-2 flex size-8 cursor-pointer items-center justify-center rounded-full bg-brand-strong text-white transition hover:opacity-90 disabled:cursor-default disabled:bg-black/15"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="rtl:-scale-x-100">
                  <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
            {draft.length > 800 ? (
              <p className="m-0 mt-1 text-end text-caption text-brand-ink/60" aria-live="polite" data-assistant-counter>
                {copy("assistant.charsLeft", { count: String(1000 - draft.length) })}
              </p>
            ) : null}
            {/* One quiet line. No separate customer-care button: the assistant hands over itself when a person is needed. */}
            <p className="m-0 mt-2 text-center text-caption leading-snug text-brand-ink/45" data-assistant-disclaimer>
              {copy("assistant.disclaimerShort")}
            </p>
          </form>
        </section>
        </AssistantPanelFrame>
      ) : null}

      <AssistantLauncherButton
        open={open}
        label={open ? copy("assistant.close") : copy("assistant.launcherLabel")}
        ariaLabel={copy("assistant.open")}
        onClick={toggle}
        unread={{ count: unread, label: copy("assistant.unread", { count: String(unread) }) }}
        panelId={panelId}
        ref={launcherRef}
      />
    </AssistantCopyProvider>
  );
}
