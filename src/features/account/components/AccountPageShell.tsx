import type { ReactNode } from "react";

import { Reveal } from "@/components/motion";

import { AccountTabNav } from "./AccountTabNav";

type AccountPageShellProps = {
  children: ReactNode;
};

/**
 * Signed-in chrome shared by every account frame: tab nav → content.
 * Auth gating lives in `src/app/(account)/layout.tsx`; the newsletter
 * placement is handled by the site footer.
 */
export function AccountPageShell({ children }: AccountPageShellProps) {
  return (
    // data-weight-cap: nothing heavier than medium on account pages (brands/swiss-arabian/account.css).
    <div className="bg-page" data-weight-cap="">
      <AccountTabNav />
      <Reveal fade>{children}</Reveal>
    </div>
  );
}
