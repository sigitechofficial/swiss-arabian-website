import type { SiteIntegrations } from "@/lib/site/siteIntegrations.types";

/**
 * The shopper's cookie choices, kept in this browser.
 *
 * Categories (the usual split on shop websites):
 *  - necessary: cart, sign-in, language, market. Always on, never asked.
 *  - analytics: our own first-party tracker, Google Analytics / Tag Manager.
 *  - marketing: Insider, and personalised on-site messages (popups and banners).
 *
 * Nothing optional runs, and no optional identifier is stored, until the shopper chooses.
 * The choice is stored as JSON under `sa_cookie_consent` with a version, so the banner can ask
 * again when the categories change. The older single answer (`sa_tracking_consent`, measurement
 * only) is not carried over: it never covered marketing, so those shoppers are asked once more.
 *
 * The record also keeps which categories the shopper was asked about (`asked`). A market only
 * offers the categories it uses, so a shopper who answered while only analytics was on was never
 * asked about marketing: when Insider or on-site messages are switched on later, that shopper is
 * asked again (see `unansweredCategories`), instead of being held to a "no" they never gave.
 */
export type ConsentCategory = "analytics" | "marketing";

export const CONSENT_CATEGORIES: readonly ConsentCategory[] = ["analytics", "marketing"];

export interface ConsentChoices {
  analytics: boolean;
  marketing: boolean;
}

interface StoredConsent extends ConsentChoices {
  version: number;
  decidedAt: string;
  /** The categories the banner offered when the shopper chose (missing in records saved before it). */
  asked?: ConsentCategory[];
}

export const CONSENT_STORAGE_KEY = "sa_cookie_consent";
/** Bump when categories change; older answers are then asked again. */
export const CONSENT_VERSION = 1;
const LEGACY_KEY = "sa_tracking_consent";
const CHANGE_EVENT = "sa-consent-change";
const OPEN_EVENT = "sa-consent-open";

/** Browser data that belongs to an optional category, removed when that category is refused. */
const CATEGORY_STORAGE: Record<ConsentCategory, { local: string[]; session: string[] }> = {
  // sa_anon_visitor: the tab's anonymous visitor id before any choice (tracker, §5.13 G4).
  analytics: { local: ["sa_visitor_id", "sa_session"], session: ["sa_session", "sa_anon_visitor"] },
  marketing: { local: ["sa_insider_uuid", "sa_insider_user"], session: [] },
};

let cachedRaw: string | null | undefined;
let cachedValue: ConsentChoices | null = null;
let cachedAsked: readonly ConsentCategory[] = [];

function readRaw(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(CONSENT_STORAGE_KEY);
  } catch {
    return null;
  }
}

/** The stored choices, or null when the shopper has not chosen (or chose under older categories). */
export function getConsent(): ConsentChoices | null {
  const raw = readRaw();
  // Same object while the stored value is unchanged, so React's external store stays stable.
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  cachedValue = null;
  cachedAsked = [];
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<StoredConsent>;
      if (parsed && parsed.version === CONSENT_VERSION) {
        cachedValue = {
          analytics: parsed.analytics === true,
          marketing: parsed.marketing === true,
        };
        cachedAsked = readAsked(parsed, cachedValue);
      }
    } catch {
      // unreadable: ask again
    }
  }
  return cachedValue;
}

/**
 * The categories a stored answer covers. A record saved before `asked` existed only proves the
 * categories it allowed were offered (a "no" may mean the category was not shown at all), so its
 * refusals are asked again once; nothing it allowed is taken away.
 */
function readAsked(parsed: Partial<StoredConsent>, choices: ConsentChoices): ConsentCategory[] {
  if (Array.isArray(parsed.asked)) {
    return CONSENT_CATEGORIES.filter((category) => parsed.asked!.includes(category));
  }
  return CONSENT_CATEGORIES.filter((category) => choices[category]);
}

/** The categories the stored answer covers (empty when the shopper has not chosen). */
export function getAskedCategories(): readonly ConsentCategory[] {
  getConsent();
  return cachedAsked;
}

/**
 * Categories this address uses that the shopper's stored answer does not cover: switched on after
 * they chose. Empty when nothing is stored (the whole banner is asked then) or all are answered.
 */
export function unansweredCategories(used: Record<ConsentCategory, boolean>): ConsentCategory[] {
  if (getConsent() === null) return [];
  const asked = getAskedCategories();
  return CONSENT_CATEGORIES.filter((category) => used[category] && !asked.includes(category));
}

/**
 * The market's rule (switchboard `consentRequired`, as Shopify's "region requires consent"): where
 * consent is not required, a shopper who made no choice counts as allowing analytics and marketing
 * (no banner, as the live Shopify stores); a stored choice always wins, so a refusal from Cookie
 * settings still stops everything. Browser only: the server never decides consent.
 */
let marketConsentRequired = true;
const ALLOWED_BY_MARKET: ConsentChoices = Object.freeze({ analytics: true, marketing: true });

/** Sets the rule from the site integrations (browser only). Returns whether it changed. */
export function setMarketConsentRequired(required: boolean): boolean {
  const next = required !== false;
  if (typeof window === "undefined" || next === marketConsentRequired) return false;
  marketConsentRequired = next;
  return true;
}

/** Tells consent readers (useConsent) to read again, e.g. after the market's rule became known. */
export function notifyConsentReaders(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function isMarketConsentRequired(): boolean {
  return marketConsentRequired;
}

/** What may run now: the stored choice, else what the market allows without one (null = ask first). */
export function getEffectiveConsent(): ConsentChoices | null {
  return getConsent() ?? (marketConsentRequired ? null : ALLOWED_BY_MARKET);
}

export function hasConsent(category: ConsentCategory): boolean {
  return getEffectiveConsent()?.[category] === true;
}

/** True once the shopper has answered the banner (see `unansweredCategories` for later additions). */
export function hasDecided(): boolean {
  return getConsent() !== null;
}

function removeStorage(category: ConsentCategory): void {
  const { local, session } = CATEGORY_STORAGE[category];
  try {
    for (const key of local) window.localStorage.removeItem(key);
    for (const key of session) window.sessionStorage.removeItem(key);
  } catch {
    // storage blocked: nothing stored either
  }
}

/**
 * Saves the choices and tells the page. Refused categories have their stored identifiers removed.
 * `asked` is what the shopper was shown when choosing; it is added to what earlier answers covered.
 * Returns true when a category that was on is now off: scripts already loaded for it (Insider,
 * Google tags) cannot be unloaded, so the caller reloads the page.
 */
export function setConsent(choices: ConsentChoices, asked: readonly ConsentCategory[] = []): boolean {
  if (typeof window === "undefined") return false;
  const before = getConsent();
  const covered = new Set<ConsentCategory>([...getAskedCategories(), ...asked]);
  // A category switched on by the shopper was, by definition, offered to them.
  for (const category of CONSENT_CATEGORIES) if (choices[category]) covered.add(category);
  const stored: StoredConsent = {
    analytics: choices.analytics,
    marketing: choices.marketing,
    version: CONSENT_VERSION,
    decidedAt: new Date().toISOString(),
    asked: CONSENT_CATEGORIES.filter((category) => covered.has(category)),
  };
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(stored));
    window.localStorage.removeItem(LEGACY_KEY);
  } catch {
    // storage blocked: the choice holds for this page only
    cachedRaw = JSON.stringify(stored);
    cachedValue = { analytics: choices.analytics, marketing: choices.marketing };
    cachedAsked = stored.asked ?? [];
  }
  if (!choices.analytics) removeStorage("analytics");
  if (!choices.marketing) removeStorage("marketing");
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { ...choices } }));
  return Boolean(
    (before?.analytics && !choices.analytics) || (before?.marketing && !choices.marketing),
  );
}

/** For useSyncExternalStore: fires on a choice in this tab or another tab. */
export function subscribeConsent(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CONSENT_STORAGE_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** The footer "Cookie settings" link: opens the choices again. */
export function openConsentSettings(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_EVENT));
}

export function subscribeConsentOpen(onOpen: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener(OPEN_EVENT, onOpen);
  return () => window.removeEventListener(OPEN_EVENT, onOpen);
}

/** What a website address loads, as the integrations switchboard says (ADR-005 phase E). */
export type ConsentIntegrations = Pick<
  SiteIntegrations,
  "analytics" | "insiderTag" | "onsiteMessages" | "firstPartyTracking"
>;

/**
 * Which optional categories this address actually uses; the banner only offers those.
 * Analytics: our first-party tracker, or GA4 / GTM on for the address's market.
 * Marketing: Insider's website tag on for the market, or personalised on-site messages.
 * All four come from the admin switchboard per brand + market (no build settings).
 */
export function consentCategoriesInUse(
  integrations: ConsentIntegrations,
): Record<ConsentCategory, boolean> {
  let analytics = false;
  let marketing = false;
  try {
    analytics =
      integrations.firstPartyTracking === true ||
      Boolean(integrations.analytics?.gtmContainerId || integrations.analytics?.ga4MeasurementId);
    marketing = Boolean(integrations.insiderTag) || integrations.onsiteMessages === true;
  } catch {
    // a broken config means nothing optional runs
  }
  return { analytics, marketing };
}

/** The footer "Cookie settings" is offered whenever something optional runs (also without a banner). */
export function consentSettingsOffered(integrations: ConsentIntegrations): boolean {
  const used = consentCategoriesInUse(integrations);
  return used.analytics || used.marketing;
}

/**
 * The banner asks first only where the market requires consent (as Shopify: no banner where it is
 * not required) and something optional is switched on for this address.
 */
export function consentBannerNeeded(integrations: ConsentIntegrations & { consentRequired?: boolean }): boolean {
  return integrations.consentRequired !== false && consentSettingsOffered(integrations);
}

/** Test helper: forget the cached reading. */
export function resetConsentCacheForTests(): void {
  cachedRaw = undefined;
  cachedValue = null;
  cachedAsked = [];
  marketConsentRequired = true;
}
