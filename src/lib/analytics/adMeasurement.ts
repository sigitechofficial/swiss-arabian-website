/**
 * What goes with an order so the server can report the same Purchase to Meta, TikTok and Snapchat,
 * and the ad click ids kept for that.
 *
 * Meta's click id is in its Pixel's own cookie. TikTok's (`ttclid`) and Snapchat's (`ScCid`) arrive
 * in the address the shopper lands on: they are held in memory, and stored only once the shopper
 * allows marketing cookies (removed again when they refuse, `consent.ts`).
 */
import { hasConsent } from "@/lib/consent/consent";
import { metaPixelActive } from "./metaPixel";
import { snapPixelActive } from "./snapPixel";
import { tiktokPixelActive } from "./tiktokPixel";

export const AD_CLICKS_KEY = "sa_ad_clicks";
/** TikTok's recommended keeping time, and the longest click window of either company. */
const CLICK_MAX_AGE_MS = 28 * 24 * 60 * 60 * 1000;
/** A ttclid can be 1000 characters; an id has no spaces. */
const CLICK_ID = /^[\x21-\x7e]{1,1000}$/;

type ClickName = "ttclid" | "sccid";
type KeptClick = { id: string; at: number };

/** The ids of the addresses opened in this visit, until they may be stored. */
let seen: Partial<Record<ClickName, KeptClick>> = {};

/** Reads an ad click from a page address (names in any case: Snapchat sends "ScCid"). */
export function noteAdClicks(search: string): void {
  for (const [name, value] of new URLSearchParams(search)) {
    const key = name.toLowerCase();
    if ((key === "ttclid" || key === "sccid") && CLICK_ID.test(value) && seen[key]?.id !== value) {
      seen[key] = { id: value, at: Date.now() };
    }
  }
}

function stored(): Partial<Record<ClickName, KeptClick>> {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(AD_CLICKS_KEY) ?? "{}");
    return value && typeof value === "object" ? (value as Partial<Record<ClickName, KeptClick>>) : {};
  } catch {
    return {};
  }
}

/** Stores the clicks of the companies whose pixel the market has. Needs marketing consent. */
export function keepAdClicks(wanted: Record<ClickName, boolean>): void {
  if (!hasConsent("marketing")) return;
  const names = (["ttclid", "sccid"] as const).filter((name) => wanted[name] && seen[name]);
  if (names.length === 0) return;
  const next = stored();
  for (const name of names) next[name] = seen[name];
  try {
    window.localStorage.setItem(AD_CLICKS_KEY, JSON.stringify(next));
  } catch {
    // storage blocked: the click is still sent with an order placed in this visit
  }
}

/** The latest click of this visit, else the stored one while it is fresh. */
function adClick(name: ClickName): string | undefined {
  const kept = seen[name] ?? stored()[name];
  if (!kept || typeof kept.id !== "string" || !(Date.now() - kept.at <= CLICK_MAX_AGE_MS)) return undefined;
  return kept.id;
}

function readCookie(name: string): string | undefined {
  const found = document.cookie.split("; ").find((part) => part.startsWith(`${name}=`));
  return found ? found.slice(name.length + 1) : undefined;
}

export type AdMeasurement = {
  marketingConsent: true;
  fbp?: string;
  fbc?: string;
  ttp?: string;
  ttclid?: string;
  scid?: string;
  sccid?: string;
  sourceUrl: string;
};

/**
 * Undefined, so nothing is sent, unless the market has an ad pixel and the shopper allows
 * marketing cookies. Each company's ids go only when the market has that company's pixel.
 */
export function adMeasurement(): AdMeasurement | undefined {
  const meta = metaPixelActive();
  const tiktok = tiktokPixelActive();
  const snap = snapPixelActive();
  if (!meta && !tiktok && !snap) return undefined;
  return {
    marketingConsent: true,
    ...(meta ? { fbp: readCookie("_fbp"), fbc: readCookie("_fbc") } : {}),
    // TikTok's Pixel also keeps the click in its own cookie.
    ...(tiktok ? { ttp: readCookie("_ttp"), ttclid: adClick("ttclid") ?? readCookie("ttclid") } : {}),
    ...(snap ? { scid: readCookie("_scid"), sccid: adClick("sccid") } : {}),
    sourceUrl: `${window.location.origin}${window.location.pathname}`,
  };
}

/** Tests only. */
export function resetAdClicksForTests(): void {
  seen = {};
}
