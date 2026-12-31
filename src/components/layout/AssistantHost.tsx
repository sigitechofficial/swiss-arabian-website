"use client";
import { useLocaleConfig } from "@/lib/i18n/ShopLocaleProvider";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { fetchAssistantEnabled } from "@/features/assistant/api/assistant.service";
import dynamic from "next/dynamic";
import type { AssistantBrowseTile } from "@/features/assistant/components/AssistantWidget";
import { chromeNavLinks, useNavigation } from "@/features/navigation";
import { getAccessToken, subscribeSession } from "@/lib/auth/token";
import { localeFromPathname } from "@/lib/i18n/localePath";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUiStore } from "@/stores/useUiStore";
import { AssistantLauncher } from "@/features/assistant/components/AssistantLauncher";
import { ASSISTANT_OPEN_EVENT } from "@/features/onsite/types";
import { forgetGuestId } from "@/features/assistant/api/assistantGuest";

/**
 * The chat window's code (about 6,000 lines with its cards and flows) loads only when the shopper
 * opens the chat (UAE-G377): pages show the small launcher (`AssistantLauncher`), and pointing at
 * it or focusing it starts the download a moment early. Pages and markets without the assistant
 * download neither.
 */
function loadWidget() {
  return import("@/features/assistant/components/AssistantWidget").then((mod) => mod.AssistantWidget);
}
const AssistantWidget = dynamic(() => loadWidget(), {
  ssr: false,
  // Pressed, code on its way: the same launcher, marked busy.
  loading: () => <AssistantLauncher onOpen={() => undefined} busy />,
});

/**
 * Pages where a chat window would get in the way: paying, the sign-in, sign-up, one-time-code and
 * password pages, where it would cover the form and a customer is in the middle of proving who they are,
 * and the return / exchange form, where the floating button sat on its Continue button.
 */
const HIDDEN_ON =
  /\/(checkout|payment|login|register|signup|sign-up|verify|otp|forgot-password|reset-password|return)(\/|$)/;

/** Waits before asking again whether the chat is on, when the question itself failed. */
const STATUS_RETRY_MS = [5_000, 20_000, 60_000, 120_000];

/**
 * Shows the shopping assistant window when the backend has switched it on for this brand and market
 * (admin: Settings → Shopping assistant; no website build setting). The
 * window is opened by the shopper, so nothing is sent before they write. A guest's chat is not saved
 * anywhere and nothing identifies them; a signed-in customer's chat is saved and comes back.
 */
export function AssistantHost() {
  const pathname = usePathname() || "/";
  const localeConfig = useLocaleConfig();
  const zoneCode = useUiStore((state) => state.catalogContext?.zoneCode) ?? "";
  const [enabled, setEnabled] = useState(false);
  // The shop's own categories with their photos (the home page's "Shop by categories", from the
  // market's menu): the welcome shows them as tiles. Nothing extra to set up in the admin.
  const { chromeItems } = useNavigation(zoneCode || undefined);
  const browse: AssistantBrowseTile[] = chromeNavLinks(chromeItems)
    .filter((door): door is typeof door & { image: string } => Boolean(door.image))
    .slice(0, 4)
    .map((door) => ({ label: door.label, image: door.image, href: door.href }));

  // Whose chat this is. When the customer signs out, signs in, or another tab does either, the window is
  // started again from nothing: the earlier messages, an open request and the loaded history belong to the
  // person who was signed in, and must never be left on screen for the next one.
  const customerKey = useAuthStore((state) => (state.bootstrapped ? (state.user?.id ?? "guest") : "pending"));
  const [otherTab, setOtherTab] = useState(0);
  const hadToken = useRef<boolean | null>(null);
  useEffect(() => {
    hadToken.current = Boolean(getAccessToken());
    // The session is in memory (UAE-G369): the other tabs announce sign-in and sign-out.
    return subscribeSession(() => {
      const has = Boolean(getAccessToken());
      if (hadToken.current !== has) {
        hadToken.current = has;
        setOtherTab((n) => n + 1);
      }
    });
  }, []);
  // A guest's chat key belongs to the guest who chatted in this browser: once someone signs in or out
  // (here or in another tab) it is dropped, so the next person on a shared computer never gets that
  // guest's saved chat or open request (UAE-G248). The first known state of the page keeps it.
  const chatOwner = `${customerKey}:${otherTab}`;
  const firstOwner = useRef<string | null>(null);
  useEffect(() => {
    if (customerKey === "pending") return;
    if (firstOwner.current === null) {
      firstOwner.current = chatOwner;
      return;
    }
    if (firstOwner.current !== chatOwner) forgetGuestId();
  }, [customerKey, chatOwner]);

  // The shopper asked for the chat (the launcher, or a pop-up's "chat with us"): from then on the
  // window is on the page. It opens by itself the first time only: after a sign-in or sign-out it
  // starts again closed.
  const [wanted, setWanted] = useState(false);
  const [openOnStart, setOpenOnStart] = useState(false);
  // Every later ask (a pop-up's "chat with us" after the window was opened and closed) opens the
  // window already on the page (UAE-G248).
  const [openAsks, setOpenAsks] = useState(0);
  const want = useCallback(() => {
    setWanted(true);
    setOpenOnStart(true);
    setOpenAsks((n) => n + 1);
  }, []);
  const started = useCallback(() => setOpenOnStart(false), []);
  // Pointer over or focus on the launcher: start downloading the window's code now.
  const [intent, setIntent] = useState(false);
  const prefetch = useCallback(() => setIntent(true), []);
  useEffect(() => {
    if (intent) void loadWidget();
  }, [intent]);
  useEffect(() => {
    window.addEventListener(ASSISTANT_OPEN_EVENT, want);
    return () => window.removeEventListener(ASSISTANT_OPEN_EVENT, want);
  }, [want]);

  useEffect(() => {
    if (!zoneCode) return;
    let cancelled = false;
    let timer: number | undefined;
    // One failed answer (a busy or restarting server) must not take the chat away for the whole visit:
    // it is asked again a few times, each time later.
    const ask = async (attempt: number) => {
      const value = await fetchAssistantEnabled(zoneCode);
      if (cancelled) return;
      if (value !== null) setEnabled(value);
      else if (attempt < STATUS_RETRY_MS.length)
        timer = window.setTimeout(() => void ask(attempt + 1), STATUS_RETRY_MS[attempt]);
    };
    void ask(0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [zoneCode]);

  if (!enabled || !zoneCode || HIDDEN_ON.test(pathname)) return null;
  if (!wanted) return <AssistantLauncher onOpen={want} onIntent={prefetch} />;
  return (
    <AssistantWidget
      key={chatOwner}
      zoneCode={zoneCode}
      locale={localeFromPathname(pathname, localeConfig)}
      browse={browse.length >= 2 ? browse : undefined}
      openOnStart={openOnStart}
      openAsks={openAsks}
      onStarted={started}
    />
  );
}
