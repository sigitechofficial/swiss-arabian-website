import { LocaleLink } from "@/lib/i18n/LocaleLink";

export function FeaturePlaceholder({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  /** Where the text sends the shopper. */
  action?: { href: string; label: string };
}) {
  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 lg:py-20">
      <div className="rounded-lg border border-sa-border bg-surface px-6 py-8 sm:px-8">
        <h1 className="capitalize font-display text-3xl text-sa-primary sm:text-4xl">{title}</h1>
        <p className="mt-4 text-sa-muted">{description}</p>
        {action ? (
          <LocaleLink href={action.href} className="mt-4 inline-flex min-h-11 items-center text-label font-semibold text-copper capitalize underline underline-offset-4">
            {action.label}
          </LocaleLink>
        ) : null}
      </div>
    </section>
  );
}
