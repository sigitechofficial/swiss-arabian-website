import type { ReactNode } from "react";
import { SapilStorefrontShell } from "./SapilStorefrontShell";

/**
 * Sapil's checkout frame: its storefront shell with the checkout's own header (C115, C118), so the
 * shared checkout layout (UAE-G854) gives each brand its checkout chrome.
 */
export function SapilCheckoutShell({ children }: { children: ReactNode }) {
  return <SapilStorefrontShell chrome="checkout">{children}</SapilStorefrontShell>;
}
