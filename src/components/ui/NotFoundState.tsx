import type { ReactNode } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";

/**
 * The page's own "not found" state (UAE-G916): a heading (one H1 per page or state), a sentence, and
 * the way back. Used when the thing a link points at does not exist or is not the shopper's (an order,
 * a subscription), instead of a bare line or a "Try again" that can never work.
 */
export function NotFoundState({
  title,
  body,
  backHref,
  backLabel,
  children,
}: {
  title: string;
  body: string;
  backHref: string;
  backLabel: string;
  children?: ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-3 px-4 py-20 text-center">
      <h1 className="m-0 font-[family-name:var(--font-display)] text-title-lg font-medium text-sa-primary">{title}</h1>
      <p className="m-0 text-body text-sa-muted">{body}</p>
      <LocaleLink
        href={backHref}
        className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full bg-terra px-6 text-label font-semibold text-white no-underline hover:bg-[var(--sa-action-primary-hover)]"
      >
        {backLabel}
      </LocaleLink>
      {children}
    </div>
  );
}
