"use client";
import { useLocaleConfig } from "@/lib/i18n/ShopLocaleProvider";

import { useConsentFor } from "@/lib/consent/useConsent";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  decideOnsiteMessage,
  fetchOnsitePage,
  fetchOnsitePreview,
  reportNoConsentVisit,
  submitOnsiteLead,
  recordOnsiteEvent,
  type OnsiteContext,
} from "@/features/onsite/api/onsite.service";
import { OnsiteBarView, OnsiteMessageView } from "@/features/onsite/components/OnsiteMessageView";
import { barEndsAt, setOnsiteBar, useHasAnnouncementSlot } from "@/features/onsite/lib/onsiteBar";
import { watchOnsiteTriggers } from "@/features/onsite/lib/watchTriggers";
import {
  ASSISTANT_LINK,
  ASSISTANT_OPEN_EVENT,
  visitSlotOf,
  type OnsiteMessage,
  type OnsiteVisitSlot,
} from "@/features/onsite/types";
import { getSessionId, getVisitorId } from "@/lib/analytics/tracker";
import { localeFromPathname } from "@/lib/i18n/localePath";
import { withoutMarketSegment } from "@/lib/site/marketLink";
import { useContentTokenValues } from "@/features/cms/hooks/useContentTokenValues";
import { fillContentData } from "@/features/cms/utils/contentTokens";
import { useCartStore } from "@/stores/useCartStore";
import { useUiStore } from "@/stores/useUiStore";

/** `?onsite_preview=<token>`: an admin testing a campaign from the playground. */
const PREVIEW_PARAM = "onsite_preview";

function previewTokenFromUrl(): string | null {
  if (typeof window === "undefined") return null;
  const token = new URLSearchParams(window.location.search).get(PREVIEW_PARAM);
  return token && token.length <= 300 ? token : null;
}

/**
 * Shows the campaigns the backend decides on: at most one bar and one popup (or slide-in) at a
 * time, each place filled once per visit (QA-89). On each page it asks which triggers matter here
 * (for example "10 seconds on the page") and which bar the visit already shows; it times the
 * triggers and asks "what should I show now?" when one fires, saying which places are taken. The
 * backend applies audience, language, frequency, holdout and page guardrails; this component only
 * displays the answers and reports shown, clicked and dismissed. Failures are silent.
 *
 * A bar is page chrome (QA-90): it is drawn in the header's announcement slot
 * (OnsiteAnnouncementSlot), stays as the shopper moves between pages, and goes when it is closed or
 * its offer ends. A page without that slot shows it along the bottom.
 */
export function OnsiteMessageHost() {
  const pathname = usePathname();
  const localeConfig = useLocaleConfig();
  const zoneCode = useUiStore((state) => state.catalogContext?.zoneCode) ?? "";
  const [popup, setPopup] = useState<OnsiteMessage | null>(null);
  const [bar, setBar] = useState<OnsiteMessage | null>(null);
  const hasSlot = useHasAnnouncementSlot();
  // Popups and bars are personalised marketing and need a stored visitor id for their frequency
  // limits, so they appear only after the shopper allowed marketing.
  const marketing = useConsentFor("marketing");
  // On for this market in the admin switchboard (settings phase 11; was NEXT_PUBLIC_ONSITE_ENABLED).
  const onsiteOn = useSiteIntegrations().onsiteMessages === true;
  const contextRef = useRef<OnsiteContext | null>(null);
  // Read when an idle nudge asks for a bag with items; kept in a ref so the timers never restart.
  const cartItems = useCartStore((state) => state.itemCount());
  const cartItemsRef = useRef(0);
  useEffect(() => {
    cartItemsRef.current = cartItems;
  }, [cartItems]);
  // The places on screen now, read by the trigger callbacks without restarting them.
  const open = useRef<Record<OnsiteVisitSlot, boolean>>({ BAR: false, POPUP: false });

  const place = useCallback((message: OnsiteMessage) => {
    const slot = visitSlotOf(message);
    open.current[slot] = true;
    if (slot === "BAR") setBar(message);
    else setPopup(message);
  }, []);

  // An admin preview shows that one saved campaign straight away, whatever its status, rules or the
  // cookie choice (it is the admin's own test). Nothing is recorded and normal rules are not asked.
  useEffect(() => {
    const token = previewTokenFromUrl();
    if (!token) return;
    let cancelled = false;
    // Rules target the page, without a market's segment on the shared address (`/~KWT/x` → `/x`).
    const path = withoutMarketSegment(window.location.pathname);
    void fetchOnsitePreview({ path, locale: localeFromPathname(path, localeConfig), zoneCode }, token)
      .then((found) => {
        if (cancelled) return;
        if (!found) {
          console.warn("[onsite] The preview link is invalid or has expired. Open a fresh one from the admin.");
          return;
        }
        place(found);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [pathname, zoneCode, localeConfig, place]);

  // Campaigns are on but the shopper has not allowed marketing: none can show. Counted once per
  // visit for the campaign results; no visitor id is made or sent.
  useEffect(() => {
    if (!onsiteOn || marketing || previewTokenFromUrl() || !zoneCode) return;
    const path = withoutMarketSegment(window.location.pathname);
    void reportNoConsentVisit({
      path,
      locale: localeFromPathname(path, localeConfig),
      zoneCode,
      sessionId: getSessionId(),
    }).catch(() => undefined);
  }, [onsiteOn, marketing, zoneCode, localeConfig]);

  useEffect(() => {
    if (!onsiteOn || !marketing || previewTokenFromUrl()) return;
    if (typeof window === "undefined") return;
    let cancelled = false;
    let stop: () => void = () => undefined;
    // The slots object is never replaced (only its flags change); the cleanup frees this page's popup slot.
    const slots = open.current;

    const context: OnsiteContext = {
      path: withoutMarketSegment(window.location.pathname),
      locale: localeFromPathname(window.location.pathname, localeConfig),
      zoneCode,
      visitorId: getVisitorId(),
      sessionId: getSessionId(),
    };
    contextRef.current = context;

    void (async () => {
      try {
        const page = await fetchOnsitePage(context);
        if (cancelled) return;
        // The visit's bar, on this page and in its language; none when it was closed, has ended, or
        // this page may show nothing (checkout).
        open.current.BAR = Boolean(page.bar);
        setBar(page.bar);
        if (page.triggers.length === 0) return;
        stop = watchOnsiteTriggers(page.triggers, (trigger, observed) => {
          const taken = (Object.keys(open.current) as OnsiteVisitSlot[]).filter((slot) => open.current[slot]);
          if (taken.length === 2) return;
          void decideOnsiteMessage(
            context,
            {
              type: trigger.type,
              seconds: trigger.type === "dwell" || trigger.type === "idle" ? observed.seconds : undefined,
              scrollPercent: trigger.type === "scroll" ? observed.scrollPercent : undefined,
              cartItems: trigger.type === "idle" ? observed.cartItems : undefined,
            },
            taken,
          )
            .then((decided) => {
              if (cancelled || !decided || open.current[visitSlotOf(decided)]) return;
              place(decided);
              void recordOnsiteEvent(context, decided.ruleId, "SHOWN").catch(() => undefined);
            })
            .catch(() => undefined);
        }, () => cartItemsRef.current);
      } catch {
        // On-site messages are optional: never disturb the page.
      }
    })();

    return () => {
      cancelled = true;
      stop();
      // A popup belongs to its page; the bar stays until the next page says otherwise.
      slots.POPUP = false;
      setPopup(null);
    };
  }, [pathname, zoneCode, marketing, onsiteOn, localeConfig, place]);

  // Marketing withdrawn or campaigns switched off: the bar goes too (outside an admin preview).
  const barAllowed = (onsiteOn && marketing) || Boolean(previewTokenFromUrl());
  // `{deliveryDays}` and the others in their texts, filled for the market (ST-56).
  const tokens = useContentTokenValues();
  const shownBar = useMemo(() => (barAllowed && bar ? fillContentData(bar, tokens) : null), [barAllowed, bar, tokens]);
  const shownPopup = useMemo(() => (popup ? fillContentData(popup, tokens) : null), [popup, tokens]);

  // A bar counting down to its offer's end goes when the offer ends.
  useEffect(() => {
    const end = bar ? barEndsAt(bar) : null;
    if (end === null) return;
    const timer = window.setTimeout(() => {
      open.current.BAR = false;
      setBar(null);
    }, Math.max(0, end - Date.now()));
    return () => window.clearTimeout(timer);
  }, [bar]);

  const report = useCallback((type: "CLICKED" | "DISMISSED", ruleId: string) => {
    if (previewTokenFromUrl()) return;
    const context = contextRef.current;
    if (context) void recordOnsiteEvent(context, ruleId, type).catch(() => undefined);
  }, []);

  // A button whose link is `assistant:open` opens the chat instead of leaving the page.
  useEffect(() => {
    if (!popup && !shownBar) return;
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[data-onsite-cta]");
      if (!link || link.getAttribute("href") !== ASSISTANT_LINK) return;
      event.preventDefault();
      window.dispatchEvent(new CustomEvent(ASSISTANT_OPEN_EVENT));
      open.current.POPUP = false;
      setPopup(null);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [popup, shownBar]);

  const closeBar = useCallback(() => {
    if (bar) report("DISMISSED", bar.ruleId);
    open.current.BAR = false;
    setBar(null);
  }, [bar, report]);
  const clickBar = useCallback(() => {
    if (bar) report("CLICKED", bar.ruleId);
  }, [bar, report]);

  // The header's announcement slot draws the bar.
  useEffect(() => {
    setOnsiteBar(shownBar ? { message: shownBar, onDismiss: closeBar, onCta: clickBar } : null);
    return () => setOnsiteBar(null);
  }, [shownBar, closeBar, clickBar]);

  return (
    <>
      {shownBar && !hasSlot ? <OnsiteBarView message={shownBar} onDismiss={closeBar} onCta={clickBar} placement="bottom" /> : null}
      {popup && shownPopup ? (
        <OnsiteMessageView
          message={shownPopup}
          onDismiss={() => {
            report("DISMISSED", popup.ruleId);
            open.current.POPUP = false;
            setPopup(null);
          }}
          onCta={() => report("CLICKED", popup.ruleId)}
          onLead={(payload) => {
            const path = withoutMarketSegment(window.location.pathname);
            const context = contextRef.current ?? {
              path,
              locale: localeFromPathname(path, localeConfig),
              zoneCode,
              visitorId: getVisitorId(),
              sessionId: getSessionId(),
            };
            return submitOnsiteLead(context, popup.ruleId, payload, previewTokenFromUrl());
          }}
        />
      ) : null}
    </>
  );
}
