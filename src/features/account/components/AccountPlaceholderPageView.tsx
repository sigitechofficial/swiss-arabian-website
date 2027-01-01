import { accountContainer } from "../constants/accountLayout";
import { AccountPageShell } from "./AccountPageShell";
import { AccountPageTitle } from "./AccountPageTitle";

type AccountPlaceholderPageViewProps = {
  title: string;
  description: string;
};

/**
 * Sections whose storefront API is not available yet still need the real
 * account chrome, so they share this shell instead of a bare stub page.
 */
export function AccountPlaceholderPageView({
  title,
  description,
}: AccountPlaceholderPageViewProps) {
  return (
    <AccountPageShell>
      <AccountPageTitle title={title} />
      <div className={`${accountContainer} pb-20`}>
        <div className="rounded-[8px] bg-white shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)] px-6 py-8 in-[[data-brand=sapil]]:rounded-lg in-[[data-brand=sapil]]:border in-[[data-brand=sapil]]:border-sa-border in-[[data-brand=sapil]]:bg-section-soft in-[[data-brand=sapil]]:shadow-none in-[[data-brand=sapil]]:py-10">
          <p className="max-w-[520px] text-label leading-relaxed text-sa-secondary">
            {description}
          </p>
        </div>
      </div>
    </AccountPageShell>
  );
}
