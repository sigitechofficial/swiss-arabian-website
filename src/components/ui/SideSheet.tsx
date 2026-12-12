"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { ReactNode, RefObject } from "react";
import { ModalDialog } from "./ModalDialog";

/**
 * A panel that slides in from the side, on the site's modal dialog (focus kept inside, page inert).
 * The backdrop is the brand's (`--brand-overlay-scrim`, owner 2026-12-12: one overlay system); the
 * panel inside is the caller's content. The side is logical (UAE-G872): `end` is the right on left-to-right pages and the left on
 * right-to-left ones; `start` the other way round.
 */
export function SideSheet({
  open,
  onClose,
  side = "end",
  className = "",
  label,
  labelledBy,
  initialFocus,
  children,
}: {
  open: boolean;
  onClose: () => void;
  side?: "start" | "end";
  className?: string;
  label?: string;
  labelledBy?: string;
  /** What gets focus when it opens; default: the first control inside. */
  initialFocus?: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  const copy = useShopCopy();
  const enter =
    side === "start"
      ? "starting:-translate-x-full rtl:starting:translate-x-full"
      : "starting:translate-x-full rtl:starting:-translate-x-full";

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      label={label}
      labelledBy={labelledBy}
      initialFocus={initialFocus}
      className="z-[1300]"
    >
      <button
        type="button"
        tabIndex={-1}
        className="absolute inset-0 cursor-pointer border-0 bg-[var(--brand-overlay-scrim)]"
        aria-label={copy("ui.sheet.close")}
        onClick={onClose}
      />
      <div
        className={`absolute inset-y-0 flex translate-x-0 transition-transform duration-300 ease-out motion-reduce:transition-none ${enter} ${
          side === "start" ? "start-0" : "end-0"
        } ${className}`}
      >
        {children}
      </div>
    </ModalDialog>
  );
}
