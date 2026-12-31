"use client";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";

import { useId } from "react";
import { ContentModal } from "@/components/ui/ContentModal";
import { formatMoney } from "@/lib/format/money";
import { TamaraWidget } from "@/features/checkout/components/TamaraWidget";
import { tamaraCountry, tamaraFallbackText, tamaraLang } from "@/features/checkout/utils/tamara";
import type { Translator } from "@/lib/i18n/messages";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useInstalmentPlan, type CustomInstalmentProvider } from "../../hooks/useInstalmentPlan";
import { TabbyPromoSnippet } from "@/features/payments/tabby/TabbyPromoSnippet";
import { withinLimits } from "@/features/payments/tabby/tabbyPromo";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";
import { useOptionalMarket } from "@/providers/MarketProvider";
import {
  INSTALMENT_PROVIDER_NAMES,
  instalmentProviders,
  payInFour,
} from "../../utils/instalments";
import {
  pdpPayAmount,
  pdpPayDone,
  pdpPayHeading,
  pdpPayLede,
  pdpPayLine,
  pdpPayLineMore,
  pdpPayMarkTamara,
  pdpPayNote,
  pdpPayPlan,
  pdpPayRing,
  pdpPaySoon,
  pdpPayStep,
  pdpPaySteps,
  pdpPayTitle,
  pdpPayWhen,
} from "@/styles/pdpChrome";

type Provider = CustomInstalmentProvider;

/** Our own block lists Tamara only; Tabby has its official snippet above it. */
const PROVIDERS: Record<Provider, { name: string; mark: string }> = {
  tamara: { name: INSTALMENT_PROVIDER_NAMES.tamara, mark: pdpPayMarkTamara },
};

/** Whether the market's checkout offers each provider now (ADR-005 phase E). */
function useLiveProviders() {
  return instalmentProviders(useSiteIntegrations().paymentPromos);
}

/** When each of the four payments is taken: today, then in 1, 2 and 3 months. */
const WHEN = [0, 1, 2, 3] as const;

/** "In 2 months" — the narrowest phones drop the "In" part so four labels still fit side by side. */
function whenParts(months: number, t: Translator): { prefix: string | null; rest: string } {
  if (months === 0) return { prefix: null, rest: t("pdp.pay.today") };
  return { prefix: t("pdp.pay.inPrefix"), rest: t("pdp.pay.months", { count: months }) };
}

function whenLabel(months: number, t: Translator): string {
  const { prefix, rest } = whenParts(months, t);
  return prefix ? `${prefix} ${rest}` : rest;
}

export { payInFour } from "../../utils/instalments";

/**
 * Tamara's official widget v2 replaces our Tamara button once the market's checkout offers
 * Tamara (the backend sends its promo only for a market with a Tamara account), a public key is
 * set and the market's country is known.
 */
export function usesTamaraWidget(
  countryCode: string | null | undefined,
  live: boolean,
  publicKey: string | null | undefined,
): boolean {
  return live && Boolean(publicKey) && tamaraCountry(countryCode) !== null;
}

/** Escape closes, the page behind stops scrolling, and focus starts on the close button. */
function PayRing({ quarters, className = pdpPayRing }: { quarters: number; className?: string }) {
  return (
    <span
      className={className}
      aria-hidden="true"
      style={{
        background: `conic-gradient(var(--copper, #8c4435) ${quarters * 90}deg, rgb(140 68 53 / 0.14) 0)`,
        mask: "radial-gradient(circle, transparent 52%, #000 54%)",
        WebkitMask: "radial-gradient(circle, transparent 52%, #000 54%)",
      }}
    />
  );
}

function PayDialog({
  provider,
  price,
  currency,
  onClose,
}: {
  provider: Provider;
  price: number;
  currency: string;
  onClose: () => void;
}) {
  const t = useShopCopy();
  const { name, mark } = PROVIDERS[provider];
  const { live } = useLiveProviders()[provider];
  const titleId = useId();
  const payments = payInFour(price, currency);

  return (
    // The site's one content modal (owner 2026-12-12): each brand's look, one behaviour.
    <ContentModal onClose={onClose} label={t("pdp.pay.title")} size="sm" closeLabel={t("promo.close")} bare>
      <section aria-labelledby={titleId} className="px-6 pt-7 pb-6 max-[599px]:px-5">

        <span className={mark}>{name}</span>
        <p className={pdpPayTitle} id={titleId}>
          {t("pdp.pay.title")}
        </p>
        <p className={pdpPayLede}>
          <TextWithLinks
            text={t("pdp.pay.lede", { ...linkSlots(["amount"]), provider: name })}
            links={{ amount: <strong>{formatMoney(price, currency)}</strong> }}
          />
        </p>

        <ol className={pdpPayPlan} aria-label={t("pdp.pay.schedule")}>
          {payments.map((amount, index) => (
            <li className={pdpPayStep} key={WHEN[index]}>
              <PayRing quarters={index + 1} />
              <p className={pdpPayAmount}>{formatMoney(amount, currency)}</p>
              <p className={pdpPayWhen}>{whenLabel(WHEN[index] ?? index, t)}</p>
            </li>
          ))}
        </ol>

        <p className={pdpPayHeading}>{t("subs.club.howItWorks")}</p>
        <ol className={pdpPaySteps}>
          <li>{t("pdp.pay.step1")}</li>
          <li>{t("pdp.pay.step2", { provider: name })}</li>
          <li>{t("pdp.pay.step3", { provider: name })}</li>
          <li>{t("pdp.pay.step4")}</li>
        </ol>

        {live ? null : <p className={pdpPaySoon}>{t("pdp.pay.soon", { provider: name })}</p>}

        <p className={pdpPayNote}>
          {t("pdp.pay.note", { provider: name })}
        </p>

        <button type="button" className={pdpPayDone} onClick={onClose}>
          {t("pdp.pay.gotIt")}
        </button>
      </section>
    </ContentModal>
  );
}

/**
 * Pay later, one slim line per provider right above the buy row (owner 2026-12-17): Tabby's official
 * snippet, then Tamara. Each shows only where this market's checkout offers it.
 */
export function PdpInstalments({ price, currency }: { price: number; currency: string }) {
  return (
    <>
      {/* Tabby draws its box in its own widget: scaled down whole (owner 2026-12-31: smaller box and text). */}
      <TabbyPromoSnippet amount={price} currency={currency} source="product" className="[zoom:0.85]" />
      <TamaraLine price={price} currency={currency} />
    </>
  );
}

/** Tamara's own widget v2; our matching line, opening our schedule, without a key or when it can't load. */
function TamaraLine({ price, currency }: { price: number; currency: string }) {
  const t = useShopCopy();
  const plan = useInstalmentPlan(price, currency);
  const lang = tamaraLang(useShopLocale());
  const tamara = useSiteIntegrations().paymentPromos.tamara;
  const countryCode = useOptionalMarket()?.catalogContext?.countryCode;
  const publicKey = tamara?.publicKey ?? "";

  // Only for amounts the market's Tamara method accepts, as in the bag (QA-77).
  if (!tamara || !(price > 0) || !withinLimits(price, tamara.minAmount, tamara.maxAmount)) return null;

  const { name, mark } = PROVIDERS.tamara;
  const line = (
    <button
      type="button"
      className={pdpPayLine}
      aria-haspopup="dialog"
      onClick={(event) => plan.openProvider("tamara", event.currentTarget)}
    >
      <span className="min-w-0 flex-1">
        {tamaraFallbackText(price, currency, lang)}{" "}
        <span className={pdpPayLineMore}>
          {t("pdp.pay.learnMore")}
          <span className="sr-only"> {t("pdp.pay.learnMoreAbout", { provider: name })}</span>
        </span>
      </span>
      <span className={mark} aria-hidden="true">{name}</span>
    </button>
  );

  return (
    <>
      {usesTamaraWidget(countryCode, true, publicKey) ? (
        // Its height is kept while it loads, so the buy row under it does not move.
        <TamaraWidget
          amount={price}
          currency={currency}
          lang={lang}
          publicKey={publicKey}
          className="min-h-14"
          fallback={line}
        />
      ) : (
        line
      )}
      {plan.open ? (
        <PayDialog provider={plan.open} price={price} currency={currency} onClose={plan.close} />
      ) : null}
    </>
  );
}
