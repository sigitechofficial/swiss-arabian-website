import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { accountBlock, accountButton, accountSectionTitle, accountTextMuted } from "@/styles/accountChrome";

type AccountEmptyBlockProps = {
  icon: LucideIcon;
  title: string;
  text?: string;
  /** One way on: a link button (the shop, the plans). */
  action?: { label: string; href: string };
  /** More inside the same block, under the text (subscriber benefits). */
  children?: ReactNode;
};

/**
 * An account page with nothing in it yet (no saved items, no reviews, no subscriptions): one white
 * block like every other section, aligned to the start, its line in the section-title style, at most one
 * button (owner, 2027-01-01).
 */
export function AccountEmptyBlock({ icon: Icon, title, text, action, children }: AccountEmptyBlockProps) {
  return (
    <section className={`${accountBlock} flex flex-col items-start gap-4`}>
      <div className="flex items-start gap-4">
        <span
          className="grid size-10 shrink-0 place-items-center rounded-full bg-[rgb(140_68_53/0.08)] text-[var(--copper)]"
          aria-hidden="true"
        >
          <Icon size={18} strokeWidth={1.6} />
        </span>
        <div className="min-w-0">
          <h2 className={accountSectionTitle}>{title}</h2>
          {text ? <p className={`m-0 mt-1 ${accountTextMuted}`}>{text}</p> : null}
        </div>
      </div>
      {children}
      {action ? (
        <LocaleLink href={action.href} className={accountButton}>
          {action.label}
        </LocaleLink>
      ) : null}
    </section>
  );
}
