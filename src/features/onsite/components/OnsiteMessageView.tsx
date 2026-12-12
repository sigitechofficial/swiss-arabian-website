"use client";

import { BottomSheet } from "@/components/ui/BottomSheet";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { ON_BOTTOM_BAR, setCampaignBottomBarHeight } from "@/lib/layout/bottomBar";
import {
  OnsiteDesignView,
  type OnsiteDesignWords,
  type OnsiteLeadPayload,
  type OnsiteLeadResult,
} from "../design/OnsiteDesignView";
import { withLocalLinks, type OnsiteDevice, type ResolvedDesign } from "../design/onsiteDesign";
import { localizeHref } from "@/lib/i18n/localePath";
import { useLocaleConfig } from "@/lib/i18n/ShopLocaleProvider";
import { usePathname } from "next/navigation";
import type { OnsiteMessage } from "../types";

const PHONE_QUERY = "(max-width: 640px)";

function phoneQuery(): MediaQueryList | null {
  return typeof window.matchMedia === "function" ? window.matchMedia(PHONE_QUERY) : null;
}

function subscribePhone(onChange: () => void): () => void {
  const query = phoneQuery();
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
}

/** Phone or desktop, for blocks a design hides on one of them. */
function useDevice(): OnsiteDevice {
  return useSyncExternalStore(
    subscribePhone,
    () => (phoneQuery()?.matches ? "mobile" : "desktop"),
    () => "desktop",
  );
}

/**
 * Campaign links in the page's market and language (`/offers/x` on `/~URD1/ar/…` opens
 * `/~URD1/ar/offers/x`): the backend writes bare site paths.
 */
function useLocalLinks(): {
  design: (design: ResolvedDesign) => ResolvedDesign;
  href: (href: string | undefined) => string | undefined;
} {
  const pathname = usePathname() ?? "/";
  const config = useLocaleConfig();
  const localize = (href: string) => localizeHref(href, pathname, config);
  return {
    design: (design) => withLocalLinks(design, localize),
    href: (href) => (href ? localize(href) : href),
  };
}

/** The drawing's own words in the page's language (the design's text is the campaign's). */
function useDesignWords(): OnsiteDesignWords {
  const t = useShopCopy();
  return {
    invalidEmail: t("onsite.words.invalidEmail"),
    phoneRequired: t("onsite.words.phoneRequired"),
    consentRequired: t("onsite.words.consentRequired"),
    failed: t("error.generic"),
    unavailable: t("onsite.words.unavailable"),
    timeLeft: t("onsite.words.timeLeft"),
    days: t("onsite.words.days"),
    hours: t("onsite.words.hours"),
    minutes: t("onsite.words.minutes"),
    seconds: t("onsite.words.seconds"),
    close: t("promo.close"),
    message: t("onsite.words.message"),
    confirmEmailToUse: t("onsite.words.confirmEmailToUse"),
  };
}

/**
 * A campaign designed in the admin playground. On a phone a popup or slide-in opens as the site's
 * bottom sheet (grab handle, 44px close; QA-88); elsewhere it is drawn as designed.
 */
function DesignedMessage({ message, onDismiss, onCta, onLead }: Props) {
  const device = useDevice();
  const words = useDesignWords();
  const design = useLocalLinks().design(message.design!);
  if (device === "mobile" && design.layout.type !== "bar") {
    return (
      <BottomSheet open onClose={onDismiss} title={words.message} bare>
        <div data-onsite-message="SHEET">
          <OnsiteDesignView design={design} device={device} frame="sheet" onClose={onDismiss} onCta={onCta} onLead={onLead} words={words} />
        </div>
      </BottomSheet>
    );
  }
  return (
    <OnsiteDesignView
      design={design}
      device={device}
      frame="viewport"
      onClose={onDismiss}
      onCta={onCta}
      onLead={onLead}
      words={words}
      modal={CampaignModal}
    />
  );
}

/**
 * A campaign bar along the bottom (pages without the header's slot). It sits on top of any bar the
 * page pins to the bottom (the bag's checkout bar, an offer page's bar) and reports its own height,
 * so the floating buttons clear both (QA-108, lib/layout/bottomBar.ts). The phone's home-indicator
 * space is left only when no pinned bar takes it.
 */
function BottomCampaignBar({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = ref.current;
    if (!bar) return;
    const report = () => setCampaignBottomBarHeight(bar.getBoundingClientRect().height);
    report();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(report);
    observer?.observe(bar);
    return () => {
      observer?.disconnect();
      setCampaignBottomBarHeight(0);
    };
  }, []);
  return (
    <div
      ref={ref}
      role="region"
      aria-label={label}
      data-onsite-message="BAR"
      style={{
        bottom: ON_BOTTOM_BAR,
        paddingBottom: `max(0px, calc(env(safe-area-inset-bottom, 0px) - ${ON_BOTTOM_BAR}))`,
      }}
      className="fixed inset-x-0 z-[210] flex items-center bg-[var(--brand-accent)] px-4 text-[var(--brand-on-accent)]"
    >
      {children}
    </div>
  );
}

/**
 * A campaign bar (QA-90). `slot`: in the header's announcement slot, one line in the announcement
 * bar's own look (≤44px on phones, ≤40px on larger screens), the site's announcement hidden while it
 * shows. `bottom`: a page without that slot draws it along the bottom of the screen, never over the
 * header.
 */
export function OnsiteBarView({
  message,
  onDismiss,
  onCta,
  placement,
}: {
  message: OnsiteMessage;
  onDismiss: () => void;
  onCta: () => void;
  placement: "slot" | "bottom";
}) {
  const t = useShopCopy();
  const device = useDevice();
  const words = useDesignWords();
  const links = useLocalLinks();
  const ctaUrl = links.href(message.ctaUrl);
  // Named by the campaign's own headline in the shopper's language (a designed campaign's first text),
  // not a generic "Message" (QA-134); the generic word only when a design has no text at all.
  const label = message.title.trim() || words.message;
  const line = message.design ? (
    <OnsiteDesignView design={links.design(message.design)} device={device} frame="slot" onClose={onDismiss} onCta={onCta} words={words} />
  ) : (
    <div className="relative flex min-h-9 w-full min-w-0 items-center justify-center gap-3 pe-11 text-center">
      <p className="m-0 min-w-0 truncate">
        <strong className="font-medium">{message.title}</strong>
        {message.body ? <span className="ms-2 opacity-90">{message.body}</span> : null}
      </p>
      {message.ctaLabel && ctaUrl ? (
        <a href={ctaUrl} onClick={onCta} className="shrink-0 whitespace-nowrap underline" data-onsite-cta>
          {message.ctaLabel}
        </a>
      ) : null}
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t("promo.close")}
        className="absolute end-0 top-1/2 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center text-lg leading-none"
      >
        ×
      </button>
    </div>
  );
  if (placement === "slot") {
    return (
      <div role="region" aria-label={label} data-onsite-message="BAR" className="flex w-full min-w-0 items-center">
        {line}
      </div>
    );
  }
  return <BottomCampaignBar label={label}>{line}</BottomCampaignBar>;
}

type Props = {
  message: OnsiteMessage;
  onDismiss: () => void;
  onCta: () => void;
  /** Sends a designed campaign's email form. */
  onLead?: (payload: OnsiteLeadPayload) => Promise<OnsiteLeadResult>;
};

/**
 * Renders a popup or slide-in the backend chose. A popup is a dialog (focus moves to Close, Escape
 * and a click outside dismiss it); bars are drawn by OnsiteBarView. No rule logic lives here.
 */
export function OnsiteMessageView(props: Props) {
  if (props.message.design) return <DesignedMessage {...props} />;
  return <PlainMessage {...props} />;
}

function PlainMessage({ message, onDismiss, onCta }: Props) {
  const t = useShopCopy();
  const closeRef = useRef<HTMLButtonElement>(null);
  const isPopup = message.slot === "POPUP";
  const ctaUrl = useLocalLinks().href(message.ctaUrl);

  const cta =
    message.ctaLabel && ctaUrl ? (
      <a
        href={ctaUrl}
        onClick={onCta}
        className={`inline-flex items-center justify-center rounded-full bg-brand-accent px-5 py-2.5 text-sm font-medium text-white no-underline transition-opacity hover:opacity-90`}
        data-onsite-cta
      >
        {message.ctaLabel}
      </a>
    ) : null;

  if (!isPopup) return <OnsiteBarView message={message} onDismiss={onDismiss} onCta={onCta} placement="bottom" />;

  return (
    // One modal dialog (UAE-G373): focus on Close and kept inside, page behind inert, Escape dismisses.
    // Above the fixed site header (z-200) so the backdrop covers the whole page.
    <ModalDialog open onClose={onDismiss} labelledBy="onsite-title" initialFocus={closeRef} className="z-[220]">
    <div
      className="flex h-full items-center justify-center bg-black/45 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
    >
      <div
        data-onsite-message="POPUP"
        className="relative w-full max-w-sm rounded-2xl bg-page p-7 text-center text-brand-ink shadow-xl"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onDismiss}
          aria-label={t("promo.close")}
          className="absolute end-1 top-1 flex size-11 cursor-pointer items-center justify-center rounded-full text-xl leading-none hover:bg-black/5"
        >
          ×
        </button>
        <h2 id="onsite-title" className="m-0 mb-2 text-xl">
          {message.title}
        </h2>
        {message.body ? <p className="m-0 mb-5 text-sm opacity-80">{message.body}</p> : null}
        {cta}
      </div>
    </div>
    </ModalDialog>
  );
}

/** A campaign popup in the site's one modal dialog: the design draws its own backdrop and panel. */
function CampaignModal({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  return (
    <ModalDialog open onClose={onClose} label={label} className="z-[220]">
      {children}
    </ModalDialog>
  );
}
