"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

type ToastTone = "success" | "error" | "info" | "warning";

/** One button on the toast, e.g. "View bag". Clicking it closes the toast first. */
export type ToastAction = { label: string; onClick: () => void };

/**
 * `announce: false` when a line on the page already says the same words (a failed payment's line
 * by the button): the toast shows, but screen readers hear it once, from the page.
 * `nextPage: true` when the toast is raised just before the shopper is sent to another page and is
 * meant to be read there ("Password updated" on the way to sign in); otherwise it closes when the
 * shopper leaves the page that raised it (O3).
 */
export type ToastOptions = { announce?: boolean; nextPage?: boolean };

type ToastState = {
  open: boolean;
  message: string;
  tone: ToastTone;
  action?: ToastAction;
  announce: boolean;
  /** The page the toast belongs to (O3); null: it travels to the next page. */
  page: string | null;
};

const CLOSED: ToastState = { open: false, message: "", tone: "info", announce: true, page: null };

function currentPage(): string {
  return typeof window === "undefined" ? "" : window.location.pathname;
}

/** A new toast's state, tied to the page it is raised on. */
function opened(message: string, tone: ToastTone, action?: ToastAction, options?: ToastOptions): ToastState {
  return {
    open: true,
    message,
    tone,
    action,
    announce: options?.announce !== false,
    page: options?.nextPage ? null : currentPage(),
  };
}

/**
 * O3: a toast belongs to the page that raised it. When the shopper goes to another page it
 * closes ("Added to bag" with its "View bag" waiting on the product page no longer follows the
 * shopper to the offer page). A filter or sort (same page, new query) or opening the bag drawer
 * (no route change) keeps it. A `nextPage` toast is adopted by the page it arrives on.
 */
function useBelongsToPage(setState: (update: (prev: ToastState) => ToastState) => void) {
  const pathname = usePathname();
  useEffect(() => {
    const here = currentPage();
    setState((prev) => {
      if (!prev.open) return prev;
      if (prev.page === null) return { ...prev, page: here };
      return prev.page === here ? prev : { ...prev, open: false };
    });
  }, [pathname, setState]);
}

type ToastApi = {
  toast: (message: string, tone?: ToastTone, action?: ToastAction, options?: ToastOptions) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

type ToastListener = (message: string, tone: ToastTone, action?: ToastAction, options?: ToastOptions) => void;

const toastListeners = new Set<ToastListener>();

export function toast(message: string, tone: ToastTone = "info", action?: ToastAction, options?: ToastOptions) {
  toastListeners.forEach((listener) => listener(message, tone, action, options));
}

/**
 * The site's rule for what a shopper just did (U115):
 * - it failed → `toastFailure`: a red toast; pass `inline: true` when the page also keeps a line by
 *   the button (the toast then doesn't announce twice);
 * - it worked → `toastSuccess`.
 * Field checks and pages that didn't load stay inline only (no toast).
 */
export function toastFailure(message: string, { inline }: { inline: boolean }) {
  toast(message, "error", undefined, { announce: !inline });
}

export function toastSuccess(message: string, action?: ToastAction) {
  toast(message, "success", action);
}

/**
 * For forms that keep their failure in state: toasts each new failure message once (the line on the
 * page stays). A retry clears the message, so the same failure toasts again if it happens again.
 */
export function useFailureToast(message: string | null | undefined, { inline }: { inline: boolean }) {
  const shown = useRef<string | null>(null);
  useEffect(() => {
    const next = message?.trim() || null;
    if (next && next !== shown.current) toastFailure(next, { inline });
    shown.current = next;
  }, [message, inline]);
}

/** Toasts each new success message once (for forms that keep their result in state). */
export function useSuccessToast(message: string | null | undefined) {
  const shown = useRef<string | null>(null);
  useEffect(() => {
    const next = message?.trim() || null;
    if (next && next !== shown.current) toastSuccess(next);
    shown.current = next;
  }, [message]);
}

/* A brand shell can show toasts in its own design: while one is mounted, the default Toaster draws nothing. */
let brandHosts = 0;
const hostListeners = new Set<() => void>();
function subscribeHosts(listener: () => void) {
  hostListeners.add(listener);
  return () => {
    hostListeners.delete(listener);
  };
}
const brandHostClaimed = () => brandHosts > 0;
const noBrandHost = () => false;

const TOAST_MS = 4000;
/** Errors stay a little longer: they ask the shopper to do something. */
const ERROR_TOAST_MS = 6000;
/** One with a button too: time to reach "View bag", then it leaves (owner, 2026-12-17: it stayed for good). */
const toastMs = (tone: ToastTone, action?: ToastAction) => (tone === "error" || action ? ERROR_TOAST_MS : TOAST_MS);

/** A live region only when the toast is the one place that says it. */
export function toastRole(state: { tone: ToastTone; announce: boolean }): "alert" | "status" | undefined {
  if (!state.announce) return undefined;
  return state.tone === "error" ? "alert" : "status";
}

export type ToastFeed = ToastState & { dismiss: () => void };

/**
 * For a brand's own toast host: the current toast (same `toast()` calls as the
 * default Toaster, which stays hidden while this hook is mounted).
 */
export function useToastFeed(): ToastFeed {
  const [state, setState] = useState<ToastState>(CLOSED);
  useBelongsToPage(setState);
  useEffect(() => {
    const show: ToastListener = (message, tone, action, options) =>
      setState(opened(message, tone, action, options));
    toastListeners.add(show);
    brandHosts += 1;
    hostListeners.forEach((l) => l());
    return () => {
      toastListeners.delete(show);
      brandHosts -= 1;
      hostListeners.forEach((l) => l());
    };
  }, []);
  useEffect(() => {
    if (!state.open) return;
    const id = window.setTimeout(() => setState((prev) => ({ ...prev, open: false })), toastMs(state.tone));
    return () => window.clearTimeout(id);
  }, [state.open, state.message, state.tone]);
  const dismiss = useCallback(() => setState((prev) => ({ ...prev, open: false })), []);
  return { ...state, dismiss };
}

export function Toaster() {
  const copy = useShopCopy();
  const claimed = useSyncExternalStore(subscribeHosts, brandHostClaimed, noBrandHost);
  const [state, setState] = useState<ToastState>(CLOSED);
  useBelongsToPage(setState);

  const show = useCallback(
    (message: string, tone: ToastTone = "info", action?: ToastAction, options?: ToastOptions) => {
      setState(opened(message, tone, action, options));
    },
    [],
  );

  useEffect(() => {
    toastListeners.add(show);
    return () => {
      toastListeners.delete(show);
    };
  }, [show]);

  const api = useMemo(() => ({ toast: show }), [show]);
  // Held while the shopper points at or tabs into it (UAE-G899: it left whatever the shopper was
  // doing); its action is never the only way there (the bag is in the header).
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (!state.open || held) return;
    const id = window.setTimeout(() => setState((prev) => ({ ...prev, open: false })), toastMs(state.tone, state.action));
    return () => window.clearTimeout(id);
  }, [state.open, state.message, state.tone, state.action, held]);

  // The brand's colours: its ink for news and success, its danger and warning colours (UAE-G899:
  // a fixed green that was not the brand's).
  const toneClass = {
    success: "bg-brand-strong",
    error: "bg-[var(--sa-action-danger,var(--brand-ink))]",
    info: "bg-brand-strong",
    warning: "bg-[var(--sa-action-warning,var(--brand-ink))]",
  }[state.tone];

  return (
    <ToastContext.Provider value={api}>
      {state.open && !claimed ? (
        // Top centre just under the header at every width (UAE-G899: a fixed 80px sat over the
        // taller headers), so it never covers sticky bars at the bottom either.
        <div className="pointer-events-none fixed inset-x-0 top-[calc(var(--site-header-h,9.25rem)+0.75rem)] z-[1400] flex justify-center px-4">
          <div
            className={`pointer-events-auto flex max-w-md items-start gap-3 rounded-md px-4 py-3 text-sm text-white shadow-[0_12px_32px_rgba(44,36,29,0.18)] ${toneClass}`}
            role={toastRole(state)}
            onMouseEnter={() => setHeld(true)}
            onMouseLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={() => setHeld(false)}
          >
            <p className="m-0">{state.message}</p>
            {state.action ? (
              <button
                type="button"
                className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-white underline underline-offset-2"
                onClick={() => {
                  const action = state.action;
                  setState((prev) => ({ ...prev, open: false }));
                  action?.onClick();
                }}
              >
                {state.action.label}
              </button>
            ) : null}
            <button
              type="button"
              className="relative mt-0.5 cursor-pointer border-0 bg-transparent p-0 text-white/80 after:absolute after:-inset-3 after:content-[''] hover:text-white"
              aria-label={copy("ui.toast.dismiss")}
              onClick={() => setState((prev) => ({ ...prev, open: false }))}
            >
              <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </div>
        </div>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return { toast };
  }
  return ctx;
}
