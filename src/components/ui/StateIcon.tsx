import type { LucideIcon } from "lucide-react";
import { stateIcon } from "@/styles/shopChrome";

/** The icon over an empty message ("Nothing to check out yet.", "Page not found"…), as the empty bag's. */
export function StateIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className={stateIcon} aria-hidden="true">
      <Icon size={24} strokeWidth={1.6} />
    </span>
  );
}
