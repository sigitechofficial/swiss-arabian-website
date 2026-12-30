import { fetchMarketPolicies } from "@/features/site-pages/api/sitePages.service";
import { serverContentTokenValues } from "@/features/cms/utils/serverContentTokens";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { sapilTranslator } from "../../i18n/server";
import type { SapilCopyKey } from "../../i18n/catalog";
import { PolicyBottle, PolicyHelpBand, PolicyLink, TwoVoice, type PolicyTone } from "./PolicyParts";
import { policyCare } from "./policyCare";
import { figureOf, policyHref, windowText } from "./SapilPolicyV2";

/**
 * Sapil's policies hub, /policies (design "Sapil policy pages redesign", owner 2026-12-24): the four
 * guides as pastel cards and quick answers, each linking to the market's own policy page. Words:
 * Sapil's `policies` messages.
 */
export async function SapilPoliciesHub() {
  const [{ zoneCode, locale }, { t }] = await Promise.all([resolveRequestCatalogMarket(), sapilTranslator()]);
  const [paths, tokens, care] = await Promise.all([
    zoneCode ? fetchMarketPolicies(zoneCode).catch(() => ({})) : Promise.resolve({}),
    serverContentTokenValues(locale, zoneCode),
    policyCare(zoneCode, locale, t),
  ]);
  // No amount set: nothing is said about free delivery.
  const amount = tokens.freeDeliveryThreshold;
  const free = figureOf(amount);
  const returns = policyHref(paths, "returns");
  const privacy = policyHref(paths, "privacy");
  const cards: Array<{
    href: string;
    tone: PolicyTone;
    mark: Parameters<typeof PolicyBottle>[0]["mark"];
    title: SapilCopyKey;
    text: string;
    go: SapilCopyKey;
  }> = [
    {
      href: policyHref(paths, "shipping"),
      tone: "sky",
      mark: free ? { kind: "number", value: free } : { kind: "section" },
      title: "policies.hubShippingTitle",
      text: amount ? t("policies.hubShippingText", { amount }) : t("policies.hubShippingTextNoAmount"),
      go: "policies.hubShippingGo",
    },
    {
      href: returns,
      tone: "pink",
      // The market's return window (After-sales), never typed (UAE-G1233).
      mark: figureOf(tokens.returnWindowDays) ? { kind: "number", value: figureOf(tokens.returnWindowDays) as string } : { kind: "section" },
      title: "policies.hubReturnsTitle",
      text: windowText(t, tokens.returnWindowDays)
        ? t("policies.hubReturnsText", { returnWindow: windowText(t, tokens.returnWindowDays) as string })
        : t("policies.hubReturnsTextNoWindow"),
      go: "policies.hubReturnsGo",
    },
    {
      href: privacy,
      tone: "mint",
      mark: { kind: "lock" },
      title: "policies.hubPrivacyTitle",
      text: t("policies.hubPrivacyText"),
      go: "policies.hubPrivacyGo",
    },
    {
      href: policyHref(paths, "terms"),
      tone: "lilac",
      mark: { kind: "section" },
      title: "policies.hubTermsTitle",
      text: t("policies.hubTermsText"),
      go: "policies.hubTermsGo",
    },
  ];
  const quick: Array<[SapilCopyKey, string]> = [
    ["policies.quickDamaged", returns],
    ["policies.quickCancel", `${returns}#cancel`],
    ["policies.quickRefund", returns],
    ["policies.quickEmails", privacy],
  ];
  return (
    <div className="sp2">
      <div className="sp2-main sp2-main--hub">
        <div className="sp2-hub-head">
          <h1>
            <TwoVoice title={t("policies.hubTitle")} accent={t("policies.hubAccent")} broken />
          </h1>
          <p>{t("policies.hubLead")}</p>
        </div>
        <div className="sp2-hub-cards">
          {cards.map((card) => (
            <PolicyLink key={card.title} href={card.href} className={`sp2-hub-card sp2-tone--${card.tone}`}>
              <PolicyBottle tone={card.tone} mark={card.mark} hub />
              <h2>{t(card.title)}</h2>
              <p className="sp2-tone-text">{card.text}</p>
              <span className="sp2-hub-card__go">
                {t(card.go)} <span className="sp2-arrow">→</span>
              </span>
            </PolicyLink>
          ))}
        </div>
        <section className="sp2-quick">
          <h2 className="sp2-h2">
            <TwoVoice title={t("policies.quickTitle")} accent={t("policies.quickAccent")} />
          </h2>
          <div className="sp2-quick__list">
            {quick.map(([label, href]) => (
              <PolicyLink key={label} href={href}>
                <span>{t(label)}</span>
                <span aria-hidden="true">→</span>
              </PolicyLink>
            ))}
          </div>
        </section>
      </div>
      <PolicyHelpBand t={t} care={care} />
    </div>
  );
}
