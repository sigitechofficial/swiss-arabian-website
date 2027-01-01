import type { ReactNode } from "react";
import { accountBlock, accountSectionTitle } from "@/styles/accountChrome";

/** The profile page's column: its sections share one width. */
export const PROFILE_MEASURE = "w-full max-w-[860px]";

/** One titled section of the profile page: a white block in the page's column. */
export function AccountPrefBlock({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
  /** Kept for callers; every block is white now (owner, 2027-01-01). */
  soft?: boolean;
}) {
  return (
    <section className={accountBlock}>
      <h2 className={accountSectionTitle}>{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}
