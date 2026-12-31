import type { LucideIcon } from "lucide-react";
import { stateIcon } from "@/styles/shopChrome";

/**
 * The icon over an empty message ("Nothing to check out yet.", "Page not found"…), as the empty bag's.
 * `className` gives a brand its own circle (same size and icon), in place of Swiss Arabian's.
 */
export function StateIcon({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  return (
    <span className={className ?? stateIcon} aria-hidden="true">
      <Icon size={24} strokeWidth={1.6} />
    </span>
  );
}
