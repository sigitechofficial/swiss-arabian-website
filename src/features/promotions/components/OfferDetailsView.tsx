"use client";

import { offerButtonLabel } from "../types/offerDestination";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopHasOwnText, useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { offerEndDay, type DiscoveryOffer } from "../types/discovery";
import { endsLineLocale } from "../utils/offerVoucher";

/** Whether an offer page has pieces to choose (a bundle), or only the offer to explain. */
export function offerHasPiecesToChoose(groups: readonly unknown[] | null | undefined): boolean {
  return Boolean(groups && groups.length > 0);
}

/**
 * The offer page for an offer with nothing to choose (a spend ladder, an order-wide discount, free
 * delivery…): its name, its steps ("Spend ⃃200, save 5%." …), when it ends, what you get, how to
 * qualify, its restrictions, and a way to shop: the offer's own destination, else every product.
 * Before, every offer page drew the bundle builder, so these offers showed an empty list and
 * prices that never came (owner, Azure dev 2026-12-14). Both brands; `className` places it.
 */
export function OfferDetailsView({
  offer,
  className,
  headingClassName,
  buttonClassName,
}: {
  offer: DiscoveryOffer;
  className?: string;
  /** The brand's page heading style. */
  headingClassName?: string;
  /** The brand's main button style. */
  buttonClassName?: string;
}) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const hasOwn = useShopHasOwnText();
  const timeZone = useMarketTimeZone();
  const endsDay = offerEndDay(offer.endsAt, timeZone, endsLineLocale({ locale, hasOwn }));
  const steps = offer.lines.map((line) => line.trim()).filter(Boolean);
  const whatYouGet = (offer.details.whatYouGet || offer.benefitSummary).trim();
  const howToQualify = (offer.details.howToQualify || offer.qualificationSummary).trim();
  // Said once: a "what you get" that only repeats the steps is left out.
  const showWhatYouGet = whatYouGet && !steps.some((step) => whatYouGet.includes(step));
  const label = offerButtonLabel(offer.destination, offer.details.ctaLabel, t);
  const shop =
    label && offer.destination.path
      ? { href: offer.destination.path, label }
      : { href: "/products", label: t("nav.shopAll") };

  return (
    <article className={`flex max-w-[720px] flex-col gap-5 text-[var(--brand-ink)] ${className ?? ""}`}>
      <header className="flex flex-col gap-2">
        {offer.badge && offer.badge !== offer.publicTitle ? (
          <p className="m-0 text-label font-semibold tracking-[0.08em] uppercase opacity-70">{offer.badge}</p>
        ) : null}
        <h1 className={`m-0 ${headingClassName ?? ""}`}>{offer.publicTitle}</h1>
        {endsDay ? <p className="m-0 text-label opacity-70">{t("promo.endsOn", { date: endsDay })}</p> : null}
      </header>
      {steps.length ? (
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {steps.map((step) => (
            <li
              key={step}
              className="rounded-2xl bg-[color-mix(in_srgb,var(--brand-ink)_6%,transparent)] px-4 py-3 text-body font-medium [overflow-wrap:anywhere]"
            >
              <bdi>{step}</bdi>
            </li>
          ))}
        </ol>
      ) : offer.shortMessage ? (
        <p className="m-0 text-body">{offer.shortMessage}</p>
      ) : null}
      {showWhatYouGet ? (
        <section className="flex flex-col gap-1">
          <h2 className="m-0 text-body font-semibold">{t("promo.details.whatYouGet")}</h2>
          <p className="m-0 text-body">{whatYouGet}</p>
        </section>
      ) : null}
      {howToQualify ? (
        <section className="flex flex-col gap-1">
          <h2 className="m-0 text-body font-semibold">{t("promo.details.howToQualify")}</h2>
          <p className="m-0 text-body">{howToQualify}</p>
        </section>
      ) : null}
      {offer.details.restrictions.length ? (
        <section className="flex flex-col gap-1">
          <h2 className="m-0 text-body font-semibold">{t("promo.details.restrictions")}</h2>
          <ul className="m-0 ps-5 text-body">
            {offer.details.restrictions.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ) : null}
      <div>
        <LocaleLink className={buttonClassName} href={shop.href}>
          {shop.label}
        </LocaleLink>
      </div>
    </article>
  );
}
