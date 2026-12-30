import { baseLanguage, normalizeLocale } from "@/lib/i18n/locales";

/**
 * Google's and Apple's own sign-in scripts and buttons. Each draws its official button in the page's
 * language and hands back an ID token, which the server checks. Loaded only by a page that shows the
 * button; nothing secret is in the browser (the client ids are public).
 *
 * Google Identity Services: developers.google.com/identity/gsi/web/reference/js-reference
 * Sign in with Apple JS: developer.apple.com/documentation/signinwithapple
 */
export type SocialProvider = "google" | "apple";

/** Trade names, the same in every language. */
export const PROVIDER_NAME: Record<SocialProvider, string> = { google: "Google", apple: "Apple" };

export type SocialAnswer =
  /** `name`: from Apple only, which tells it at the first sign-in and never again. */
  | { kind: "token"; idToken: string; name?: { firstName?: string; lastName?: string } }
  /** The browser did not let the provider's window open. */
  | { kind: "blocked" }
  | { kind: "failed" };

export type DrawButton = {
  host: HTMLElement;
  clientId: string;
  nonce: string;
  locale: string;
  onAnswer: (answer: SocialAnswer) => void;
};

type GoogleApi = {
  initialize: (config: {
    client_id: string;
    nonce: string;
    ux_mode: "popup";
    callback: (response: { credential?: string }) => void;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type: "standard";
      theme: "outline";
      size: "large";
      text: "continue_with";
      shape: "pill";
      logo_alignment: "center";
      width: number;
      locale: string;
    },
  ) => void;
};

type AppleApi = {
  init: (config: {
    clientId: string;
    scope: string;
    redirectURI: string;
    state: string;
    nonce: string;
    usePopup: true;
  }) => void;
};

type ProviderWindow = {
  google?: { accounts?: { id?: GoogleApi } };
  AppleID?: { auth?: AppleApi };
};

const GOOGLE_SCRIPT = "https://accounts.google.com/gsi/client";
const APPLE_SCRIPT_BASE = "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1";
const LOAD_TIMEOUT_MS = 10_000;

/** Apple's widest button (Google's is 400). Both are drawn the same width and height, as their rules ask. */
export const SOCIAL_BUTTON_MAX_WIDTH = 375;
export const SOCIAL_BUTTON_HEIGHT = 40;

/**
 * Apple's script comes in one file per language, and only these exist
 * (developer.apple.com, "Incorporating Sign in with Apple into other platforms"). Another language
 * reads English. A language with several countries uses the first one here unless the page names one.
 */
const APPLE_LOCALES = [
  "en_US", "en_GB", "ar_SA", "fr_FR", "fr_CA", "ca_ES", "cs_CZ", "da_DK", "de_DE", "el_GR", "es_ES", "es_MX",
  "fi_FI", "hr_HR", "hu_HU", "id_ID", "it_IT", "iw_IL", "ja_JP", "ko_KR", "ms_MY", "nl_NL", "no_NO", "pl_PL",
  "pt_BR", "pt_PT", "ro_RO", "ru_RU", "sk_SK", "sv_SE", "th_TH", "tr_TR", "uk_UA", "vi_VI", "zh_CN", "zh_HK", "zh_TW",
];

export function appleLocale(locale: string): string {
  const code = normalizeLocale(locale).replace(/-/g, "_");
  return (
    APPLE_LOCALES.find((known) => known.toLowerCase() === code) ??
    APPLE_LOCALES.find((known) => known.startsWith(`${baseLanguage(locale)}_`)) ??
    APPLE_LOCALES[0]!
  );
}

const loading = new Map<string, Promise<unknown>>();

/** Loads a provider's script once and keeps what it made; a failed load can be tried again. */
function loadProvider<Api>(src: string, read: (from: ProviderWindow) => Api | undefined): Promise<Api> {
  const known = loading.get(src) as Promise<Api> | undefined;
  if (known) return known;
  const load = new Promise<Api>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      window.clearTimeout(timer);
      script.remove();
      loading.delete(src);
      reject(new Error("sign-in script did not load"));
    };
    const timer = window.setTimeout(fail, LOAD_TIMEOUT_MS);
    script.src = src;
    script.async = true;
    script.onerror = fail;
    script.onload = () => {
      const api = read(window as unknown as ProviderWindow);
      if (!api) return fail();
      window.clearTimeout(timer);
      resolve(api);
    };
    document.head.append(script);
  });
  loading.set(src, load);
  return load;
}

/**
 * A new, empty place for the button each time it is drawn: Apple's script adds its click handling to
 * the element, so drawing twice into one element would open two windows. Keyboard focus is kept.
 */
function place(host: HTMLElement, draw: (into: HTMLElement) => void): void {
  const hadFocus = host.contains(document.activeElement);
  const into = document.createElement("div");
  into.className = "flex w-full justify-center";
  host.replaceChildren(into);
  draw(into);
  if (hadFocus) into.querySelector<HTMLElement>('[role="button"]')?.focus();
}

export type DrawnButton = { remove: () => void };

/** Google's button. A window the customer closes gives no answer at all, so nothing is shown. */
async function drawGoogle({ host, clientId, nonce, locale, onAnswer }: DrawButton): Promise<DrawnButton> {
  // The language is asked for twice: `hl` words the button Google draws first, `locale` the one in its frame.
  const language = normalizeLocale(locale).replace(/-/g, "_");
  const api = await loadProvider(`${GOOGLE_SCRIPT}?hl=${language}`, (from) => from.google?.accounts?.id);
  let live = true;
  let drawnWidth = 0;
  api.initialize({
    client_id: clientId,
    nonce,
    ux_mode: "popup",
    callback: ({ credential }) => {
      if (live) onAnswer(credential ? { kind: "token", idToken: credential } : { kind: "failed" });
    },
  });
  // Google takes a width in pixels, so the button is drawn again when its place changes (a turned phone).
  const draw = () => {
    const width = Math.min(Math.floor(host.clientWidth) || SOCIAL_BUTTON_MAX_WIDTH, SOCIAL_BUTTON_MAX_WIDTH);
    if (!live || width === drawnWidth) return;
    drawnWidth = width;
    place(host, (into) =>
      api.renderButton(into, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "pill",
        logo_alignment: "center",
        width,
        locale: language,
      }),
    );
  };
  draw();
  const resized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(draw);
  resized?.observe(host);
  return {
    remove: () => {
      live = false;
      resized?.disconnect();
    },
  };
}

/** What Apple reports when the customer closed its window or started again: nothing went wrong. */
const APPLE_CUSTOMER_LEFT = new Set(["popup_closed_by_user", "user_cancelled_authorize", "user_trigger_new_signin_flow"]);

type AppleSuccess = {
  authorization?: { id_token?: string; state?: string };
  user?: { name?: { firstName?: unknown; lastName?: unknown } };
};
type AppleFailure = { error?: string };

/** Apple's documentation shows the answer under `data`; its script has also sent it directly. */
function appleDetail<T>(event: Event): T {
  const detail = ((event as CustomEvent<unknown>).detail ?? {}) as { data?: T } & T;
  return detail.data ?? detail;
}

/** The longest first or last name the server takes. */
const NAME_MAX = 100;

/** The name the customer let Apple share, or nothing: after the first sign-in Apple leaves it out. */
function appleName(user: AppleSuccess["user"]): { firstName?: string; lastName?: string } {
  const part = (value: unknown) => (typeof value === "string" ? value.trim().slice(0, NAME_MAX) || undefined : undefined);
  return { firstName: part(user?.name?.firstName), lastName: part(user?.name?.lastName) };
}

/**
 * The address registered at Apple for this website: one per address, the same in every language and
 * market. With the pop-up nothing is ever sent there, but Apple refuses one it does not know.
 */
export function appleReturnAddress(): string {
  return `${window.location.origin}/login`;
}

/**
 * Sent with every Apple sign-in and expected back. One for the page's life: a window opened just before
 * the button was drawn again (a new nonce) still answers with it.
 */
let appleState: string | null = null;
function appleStateOfPage(): string {
  appleState ??= Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return appleState;
}

async function drawApple({ host, clientId, nonce, locale, onAnswer }: DrawButton): Promise<DrawnButton> {
  const api = await loadProvider(`${APPLE_SCRIPT_BASE}/${appleLocale(locale)}/appleid.auth.js`, (from) => from.AppleID?.auth);
  const state = appleStateOfPage();
  const onSuccess = (event: Event) => {
    const { authorization, user } = appleDetail<AppleSuccess>(event);
    // An answer to a sign-in this button did not start is not used.
    const idToken = authorization?.state === state ? authorization.id_token : undefined;
    onAnswer(idToken ? { kind: "token", idToken, name: appleName(user) } : { kind: "failed" });
  };
  const onFailure = (event: Event) => {
    const { error = "" } = appleDetail<AppleFailure>(event);
    if (APPLE_CUSTOMER_LEFT.has(error)) return;
    onAnswer({ kind: error === "popup_blocked_by_browser" ? "blocked" : "failed" });
  };
  place(host, (into) => {
    into.id = "appleid-signin";
    into.style.maxWidth = `${SOCIAL_BUTTON_MAX_WIDTH}px`;
    into.style.marginInline = "auto";
    into.style.height = `${SOCIAL_BUTTON_HEIGHT}px`;
    into.style.cursor = "pointer";
    Object.assign(into.dataset, { mode: "center-align", type: "continue", color: "white", border: "true", borderRadius: "50" });
    api.init({
      clientId,
      // The email is in Apple's token; the name comes only with the first answer, to this page.
      scope: "name email",
      redirectURI: appleReturnAddress(),
      state,
      nonce,
      usePopup: true,
    });
  });
  document.addEventListener("AppleIDSignInOnSuccess", onSuccess);
  document.addEventListener("AppleIDSignInOnFailure", onFailure);
  return {
    remove: () => {
      document.removeEventListener("AppleIDSignInOnSuccess", onSuccess);
      document.removeEventListener("AppleIDSignInOnFailure", onFailure);
    },
  };
}

export const drawProviderButton: Record<SocialProvider, (options: DrawButton) => Promise<DrawnButton>> = {
  google: drawGoogle,
  apple: drawApple,
};

/**
 * The page is open inside another app (Instagram, Facebook…), not in a browser. Google refuses to sign
 * anyone in there ("403 disallowed_useragent"), so its button would only lead to an error page.
 * Android names such a page "wv"; on iPhone and iPad every real browser names Safari and these do not.
 */
export function isInsideAnotherApp(userAgent: string = navigator.userAgent): boolean {
  return /; wv\)/.test(userAgent) || (/iPhone|iPad|iPod/.test(userAgent) && !/Safari\//.test(userAgent));
}
