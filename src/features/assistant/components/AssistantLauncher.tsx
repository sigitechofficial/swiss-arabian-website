"use client";

import { useEffect, type Ref } from "react";
import { ABOVE_BOTTOM_BAR, setFloatingButtonSpace } from "@/lib/layout/bottomBar";
import { useShopTranslator } from "@/lib/i18n/ShopLocaleProvider";

type LauncherButtonProps = {
  open: boolean;
  /** "Ask our AI Advisor" / "Close". */
  label: string;
  /** The button's accessible name. */
  ariaLabel: string;
  onClick: () => void;
  /** Replies that arrived while the chat was closed (badge), with its accessible text. */
  unread?: { count: number; label: string };
  panelId?: string;
  /** The chat's code is on its way (first open). */
  busy?: boolean;
  /** Pointer over or focus on the button: a hint that the chat may open soon. */
  onIntent?: () => void;
  ref?: Ref<HTMLButtonElement>;
  /**
   * "icon" (default): a round button; its label slides out on hover (devices with a pointer) and
   * on keyboard focus, and shows while the chat is open. "pill": the label always shows.
   * A round button keeps the price, "Add to bag" and the trust strip free on phones and tablets
   * (UAE-G715); the full pill covered 9-14 items while scrolling.
   */
  variant?: AssistantLauncherVariant;
};

export type AssistantLauncherVariant = "icon" | "pill";

/**
 * The chat's launcher pill, the one button every page shows where the assistant is on. Kept apart
 * from the chat window (UAE-G377): a page loads this small file, and the window's code (about
 * 6,000 lines with its cards and flows) only when the shopper opens the chat. The window draws the
 * same button once it is there.
 */
/** The launcher's offset from the bottom (0.75rem), its height (h-14) and a 12px gap. */
const LAUNCHER_SPACE_PX = 12 + 56 + 12;

export function AssistantLauncherButton({
  open,
  label,
  ariaLabel,
  onClick,
  unread,
  panelId,
  busy = false,
  onIntent,
  ref,
  variant = "icon",
}: LauncherButtonProps) {
  const labelShown = open || variant === "pill";
  // The room the button takes (its 0.75rem offset, its 56px height and a 12px gap), reserved once at
  // the end of the page while it shows, so a page's last line scrolls clear of it (J-UX5).
  useEffect(() => {
    setFloatingButtonSpace(LAUNCHER_SPACE_PX);
    return () => setFloatingButtonSpace(0);
  }, []);
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerEnter={onIntent}
      onFocus={onIntent}
      onTouchStart={onIntent}
      aria-label={ariaLabel}
      aria-expanded={open}
      aria-controls={open ? panelId : undefined}
      aria-busy={busy || undefined}
      data-assistant-launcher
      data-variant={labelShown ? "pill" : "icon"}
      ref={ref}
      // Above any bar pinned to the bottom (the product page's Add to bag bar).
      style={{ bottom: ABOVE_BOTTOM_BAR("0.75rem") }}
      // On a phone the open panel fills the screen and has its own close button: the launcher would
      // only cover the panel's footer (the Customer care link), so it is hidden while open.
      // Round by default; the label opens out on hover or keyboard focus (UAE-G715).
      className={`${open ? "max-sm:hidden " : ""}${labelShown ? "ps-4 pe-5 " : "px-[17px] hover:ps-4 hover:pe-5 focus-visible:ps-4 focus-visible:pe-5 "}group fixed end-4 z-[205] flex h-14 min-w-14 cursor-pointer items-center rounded-full bg-brand-strong text-white transition-[box-shadow,transform] duration-300 ease-out shadow-[0_14px_34px_-8px_rgba(0,0,0,0.55),0_0_0_1px_rgba(255,255,255,0.12)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-8px_rgba(0,0,0,0.5),0_0_0_1px_rgba(0,0,0,0.08)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black/50`}
    >
      {/* The glow: a ring that grows out of the pill's border and fades, every 1.5 seconds. */}
      {open ? null : <span aria-hidden="true" data-launcher-glow className="sa-assistant-glow pointer-events-none absolute inset-0 rounded-full" />}
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0 text-brand-spark transition-transform duration-500 group-hover:rotate-12">
        <path d="M12 2.5c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7Z" fill="currentColor" />
        <path d="M18.5 15c.2 1.8.9 2.5 2.7 2.7-1.8.2-2.5.9-2.7 2.7-.2-1.8-.9-2.5-2.7-2.7 1.8-.2 2.5-.9 2.7-2.7Z" fill="currentColor" opacity="0.7" />
      </svg>
      {/* Available now: the same green dot as the panel header, on the button's bottom corner (the
          unread count has the top corner). */}
      {open ? null : (
        <span
          aria-hidden="true"
          data-launcher-online
          className="absolute bottom-0 end-0.5 size-3 rounded-full bg-emerald-500 ring-2 ring-white max-sm:bottom-0.5 max-sm:end-1"
        />
      )}
      <span
        className={
          labelShown
            ? "ms-2.5 whitespace-nowrap text-body-sm font-semibold tracking-wide"
            : "ms-0 max-w-0 overflow-hidden whitespace-nowrap text-body-sm font-semibold tracking-wide opacity-0 transition-[max-width,opacity,margin] duration-300 ease-out group-hover:ms-2.5 group-hover:max-w-[16rem] group-hover:opacity-100 group-focus-visible:ms-2.5 group-focus-visible:max-w-[16rem] group-focus-visible:opacity-100 motion-reduce:transition-none"
        }
      >
        {label}
      </span>
      {unread && unread.count > 0 && !open ? (
        <span
          className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-caption font-bold text-brand-accent ring-2 ring-brand-accent"
          aria-label={unread.label}
        >
          {unread.count}
        </span>
      ) : null}
    </button>
  );
}

/**
 * The launcher before the chat's code is loaded, in the page's language: opening it (or `onIntent`,
 * to start the download a moment early) is the host's to handle.
 */
export function AssistantLauncher({
  onOpen,
  onIntent,
  busy = false,
}: {
  onOpen: () => void;
  onIntent?: () => void;
  busy?: boolean;
}) {
  const copy = useShopTranslator();
  return (
    <AssistantLauncherButton
      open={false}
      label={copy("assistant.launcherLabel")}
      ariaLabel={copy("assistant.open")}
      onClick={onOpen}
      onIntent={onIntent}
      busy={busy}
    />
  );
}
