import type { ReactNode } from "react";
import { accountContainer } from "../constants/accountLayout";

/** The profile page's column: its sections share one width. */
export const PROFILE_MEASURE = "w-full max-w-[860px]";

/** One titled section of the profile page. */
export function AccountPrefBlock({
  title,
  children,
  soft,
}: {
  title: string;
  children: ReactNode;
  soft?: boolean;
}) {
  return (
    <section
      className={`border-b border-sa-border py-4 ${
        soft ? "bg-section-soft" : "bg-page"
      }`}
    >
      <div className={accountContainer}>
        <div className={PROFILE_MEASURE}>
          <h3 className="text-label font-semibold text-sa-primary">{title}</h3>
          <div className="mt-3 border-t border-sa-border pt-3">{children}</div>
        </div>
      </div>
    </section>
  );
}
