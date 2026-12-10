"use client";

import type { ReactNode, RefObject } from "react";
import { ModalDialog } from "@/components/ui/ModalDialog";

/**
 * Where the assistant panel lives. `modal` (phones, UAE-G882): inside the site's modal dialog, so
 * the page behind is inert and dimmed, Tab stays in the chat, Escape and Back close it, and a tap
 * on the dimmed page closes it. Otherwise the panel floats beside the page as it is.
 */
export function AssistantPanelFrame({
  modal,
  onClose,
  labelledBy,
  initialFocus,
  children,
}: {
  modal: boolean;
  onClose: () => void;
  labelledBy: string;
  initialFocus?: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  if (!modal) return <>{children}</>;
  return (
    <ModalDialog open onClose={onClose} labelledBy={labelledBy} initialFocus={initialFocus} className="z-[205]">
      <div className="absolute inset-0 bg-[rgba(24,20,17,0.35)]" aria-hidden="true" onClick={onClose} />
      {children}
    </ModalDialog>
  );
}
