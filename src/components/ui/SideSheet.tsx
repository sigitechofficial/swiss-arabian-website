"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { ReactNode } from "react";
import { ModalDialog } from "./ModalDialog";

/** A panel that slides in from the side, on the site's modal dialog (focus kept inside, page inert). */
export function SideSheet({
  open,
  onClose,
  side = "right",
  className = "",
  label,
  labelledBy,
  children,
}: {
  open: boolean;
  onClose: () => void;
  side?: "left" | "right";
  className?: string;
  label?: string;
  labelledBy?: string;
  children: ReactNode;
}) {
  const copy = useShopCopy();
  const enter = side === "left" ? "starting:-translate-x-full" : "starting:translate-x-full";

  return (
    <ModalDialog open={open} onClose={onClose} label={label} labelledBy={labelledBy} className="z-[1300]">
      <button
        type="button"
        tabIndex={-1}
        className="absolute inset-0 cursor-pointer border-0 bg-[rgba(24,20,17,0.4)] backdrop-blur-[6px]"
        aria-label={copy("ui.sheet.close")}
        onClick={onClose}
      />
      <div
        className={`absolute inset-y-0 flex translate-x-0 transition-transform duration-300 ease-out motion-reduce:transition-none ${enter} ${
          side === "left" ? "left-0" : "right-0"
        } ${className}`}
      >
        {children}
      </div>
    </ModalDialog>
  );
}
