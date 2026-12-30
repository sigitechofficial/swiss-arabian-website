import type { MarketPolicies, SitePage } from "@/features/site-pages/api/sitePages.service";
import type { D2PolicyViewProps } from "@/features/site-pages/sitePageRouteBase";
import { sanitizePageHtml, withoutRepeatedTitle } from "@/lib/html/sanitizePageHtml";
import { intlLocale } from "@/lib/i18n/locales";
import { CookieSettingsLink } from "@/components/layout/CookieSettingsLink";
import { serverContentTokenValues } from "@/features/cms/utils/serverContentTokens";
import type { ContentTokenValues } from "@/features/cms/utils/contentTokens";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import type { SapilTranslator } from "../../i18n/SapilCopy";
import { sapilTranslator } from "../../i18n/server";
import {
  PolicyBottle,
  PolicyFullText,
  PolicyHelpBand,
  PolicyLink,
  PolicyQuestions,
  PolicyTick,
  TwoVoice,
  richMessage,
} from "./PolicyParts";
import { policyCare, type PolicyCare } from "./policyCare";
import { PolicyTrackForm } from "./PolicyTrackForm";

/**
 * Sapil's policy pages, v2 (design "Sapil policy pages redesign", owner 2026-12-24): Design 2 under
 * Website → Page designs, Design 1 (the policy's text) stays the default. Ported from the design's
 * HTML; its words are Sapil's messages (`policies.json`, English and Arabic). Links go to the
 * market's own pages. Our header and footer stay around it. Every page keeps the policy's own text
 * (Pages & policies), folded at its end.
 */

/** Where each policy lives on this market (Pages & policies), with a safe fallback. */
export function policyHref(paths: MarketPolicies, kind: "shipping" | "returns" | "privacy" | "terms"): string {
  const pick =
    kind === "shipping"
      ? paths.SHIPPING
      : kind === "returns"
        ? (paths.EXCHANGE ?? paths.REFUND)
        : kind === "privacy"
          ? paths.PRIVACY
          : paths.TERMS;
  return pick ?? "/policies";
}

/** The number in a value ("AED 100" → "100", "7 days" → "7"), for the drawn bottle. */
export function figureOf(value: string | null | undefined): string | null {
  const digits = value?.match(/[\d٠-٩][\d٠-٩.,]*/)?.[0];
  return digits ?? null;
}

/**
 * A window in days in the page's language ("14 days", "يوم واحد"), from the market's value (a number
 * as text, `{returnWindowDays}`); null when the market has none.
 */
export function windowText(t: SapilTranslator, value: string | null | undefined): string | null {
  const count = value ? Number(value.replace(/[^\d]/g, "")) : NaN;
  return Number.isFinite(count) && count > 0 ? t("policies.windowDays", { count }) : null;
}

/** "5–10 working days", from the market's range as text (`{refundDays}`, `{deliveryDays}`); null when it has none. */
function workingDays(t: SapilTranslator, days: string | null | undefined): string | null {
  const count = Number(days?.match(/\d+/g)?.at(-1));
  return days && count > 0 ? t("policies.workingDays", { days, count }) : null;
}

function policyText(page: SitePage): string {
  return withoutRepeatedTitle(sanitizePageHtml(page.bodyHtml, { demoteH1: true }), page.title);
}

function lastUpdated(page: SitePage, locale: string): string | null {
  const date = page.updatedAt ? new Date(page.updatedAt) : null;
  if (!date || Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(intlLocale(locale), { day: "numeric", month: "long", year: "numeric" });
}

export async function SapilPolicyV2({ page, policyType, policyPaths, locale }: D2PolicyViewProps) {
  const [{ zoneCode }, { t }] = await Promise.all([resolveRequestCatalogMarket(), sapilTranslator()]);
  // The market's own values (never typed): delivery amount, fee and days (the design's [FEE], [DAYS]),
  // the return and exchange windows (After-sales, UAE-G1233), the refund days and the time to cancel (ST-56).
  const [tokens, care] = await Promise.all([serverContentTokenValues(locale, zoneCode), policyCare(zoneCode, locale, t)]);
  const updated = lastUpdated(page, locale);
  const body =
    policyType === "SHIPPING" ? (
      <ShippingV2 t={t} tokens={tokens} />
    ) : policyType === "PRIVACY" ? (
      <PrivacyV2 t={t} care={care} updated={updated} />
    ) : policyType === "TERMS" ? (
      <TermsV2 t={t} paths={policyPaths} updated={updated} />
    ) : (
      <ReturnsV2 t={t} tokens={tokens} care={care} />
    );
  return (
    <div className="sp2">
      <div className="sp2-main">
        {body}
        <PolicyFullText label={t("policies.readFullPolicy")} html={policyText(page)} />
      </div>
      <PolicyHelpBand t={t} care={care} />
    </div>
  );
}

function ShippingV2({ t, tokens }: { t: SapilTranslator; tokens: ContentTokenValues }) {
  // No amount set: nothing is said about free delivery.
  const amount = tokens.freeDeliveryThreshold;
  const free = figureOf(amount);
  const time = workingDays(t, tokens.deliveryDays);
  const knows = [1, 2, 3] as const;
  return (
    <>
      <section className="sp2-hero sp2-tone--sky">
        <div className="sp2-hero__text">
          <h1>
            <TwoVoice title={t("policies.shipTitle")} accent={t("policies.shipAccent")} broken />
          </h1>
          <p className="sp2-hero__lead sp2-tone-text">
            {amount ? t("policies.shipLead", { amount }) : t("policies.shipLeadNoAmount")}
          </p>
          <PolicyLink href="#track" className="sp2-btn sp2-btn--blue">
            {t("policies.shipTrack")}
          </PolicyLink>
        </div>
        <PolicyBottle
          tone="sky"
          mark={free ? { kind: "number", value: free, label: t("policies.bottleShipsFree") } : { kind: "section" }}
          className="sp2-hero__art"
        />
      </section>
      {amount || tokens.deliveryFee || time ? (
        <section className="sp2-section">
          <h2 className="sp2-h2">
            <TwoVoice title={t("policies.costTitle")} accent={t("policies.costAccent")} />
          </h2>
          <dl className="sp2-costs">
            {amount ? (
              <div>
                <dt>{t("policies.costFreeLabel", { amount })}</dt>
                <dd>{t("policies.costFree")}</dd>
              </div>
            ) : null}
            {tokens.deliveryFee ? (
              <div>
                <dt>{amount ? t("policies.costUnderLabel", { amount }) : t("policies.costFeeLabel")}</dt>
                <dd>{tokens.deliveryFee}</dd>
              </div>
            ) : null}
            {time ? (
              <div>
                <dt>{t("policies.costTimeLabel")}</dt>
                <dd>{time}</dd>
              </div>
            ) : null}
          </dl>
        </section>
      ) : null}
      <section className="sp2-panel sp2-panel--center">
        <div className="sp2-panel__head">
          <h2 className="sp2-h2 sp2-h2--40">
            <TwoVoice title={t("policies.packTitle")} accent={t("policies.packAccent")} />
          </h2>
          <p className="sp2-body">{t("policies.packText")}</p>
        </div>
        <div className="sp2-timeline">
          <div className="sp2-timeline__bar">
            <div className="sp2-timeline__now">{t("policies.packNow")}</div>
            <div className="sp2-timeline__next">{t("policies.packNext")}</div>
          </div>
          <div className="sp2-timeline__times">
            <span>{t("policies.packStart")}</span>
            <span>{t("policies.packEnd")}</span>
          </div>
        </div>
      </section>
      <PolicyQuestions
        title={t("policies.knowTitle")}
        items={knows.map((n) => ({ q: t(`policies.know${n}Q`), a: t(`policies.know${n}A`) }))}
      />
      <section id="track" className="sp2-find">
        <h2 className="sp2-h2 sp2-h2--40">
          <TwoVoice title={t("policies.findTitle")} accent={t("policies.findAccent")} />
        </h2>
        <PolicyTrackForm />
      </section>
    </>
  );
}

function ReturnsV2({ t, tokens, care }: { t: SapilTranslator; tokens: ContentTokenValues; care: PolicyCare }) {
  const four = [1, 2, 3, 4] as const;
  // The market's windows (After-sales); a figure the market has no value for is left out.
  const returnWindow = windowText(t, tokens.returnWindowDays);
  const exchangeWindow = windowText(t, tokens.exchangeWindowDays);
  const cancelWindow = tokens.cancelWindow;
  const refundDays = workingDays(t, tokens.refundDays);
  const days = figureOf(tokens.returnWindowDays);
  const stats = [
    cancelWindow ? { label: t("policies.stat1Label"), value: cancelWindow } : null,
    exchangeWindow ? { label: t("policies.stat2Label"), value: exchangeWindow } : null,
    returnWindow ? { label: t("policies.stat3Label"), value: returnWindow } : null,
    refundDays ? { label: t("policies.stat4Label"), value: refundDays } : null,
  ].filter((stat): stat is { label: string; value: string } => Boolean(stat));
  return (
    <>
      <section className="sp2-hero sp2-hero--returns sp2-tone--pink">
        <div className="sp2-hero__text">
          <h1>
            <TwoVoice title={t("policies.retTitle")} accent={t("policies.retAccent")} broken />
          </h1>
          <p className="sp2-hero__lead sp2-tone-text">
            {returnWindow ? t("policies.retLead", { returnWindow }) : t("policies.retLeadNoWindow")}
          </p>
          <div className="sp2-actions">
            <a href="#start" className="sp2-btn sp2-btn--blue">
              {t("policies.retStart")}
            </a>
            <a href="#cancel" className="sp2-btn sp2-btn--white">
              {t("policies.retCancel")}
            </a>
          </div>
        </div>
        <PolicyBottle
          tone="pink"
          mark={days ? { kind: "number", value: days, label: t("policies.bottleDays") } : { kind: "section" }}
          className="sp2-hero__art"
        />
      </section>
      <dl className="sp2-stats">
        {stats.map((stat) => (
          <div key={stat.label}>
            <dt>{stat.label}</dt>
            <dd>{stat.value}</dd>
          </div>
        ))}
      </dl>
      <section id="start" className="sp2-section">
        <h2 className="sp2-h2">
          <TwoVoice title={t("policies.stepsTitle")} accent={t("policies.stepsAccent")} />
        </h2>
        <ol className="sp2-steps">
          {four.map((n) => (
            <li key={n}>
              <div className="sp2-steps__n">{n}</div>
              <div>
                <h3>{t(`policies.step${n}Title`)}</h3>
                <p>{t(`policies.step${n}Text`, { phone: care.phone })}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section className="sp2-panel">
        <div className="sp2-panel__head">
          <h2 className="sp2-h2 sp2-h2--40">
            <TwoVoice title={t("policies.checkTitle")} accent={t("policies.checkAccent")} />
          </h2>
          <p className="sp2-body">{t("policies.checkText")}</p>
        </div>
        <ul className="sp2-checks">
          {four.map((n) => (
            <li key={n}>
              <PolicyTick />
              <span>{t(`policies.check${n}`)}</span>
            </li>
          ))}
        </ul>
      </section>
      <PolicyQuestions
        title={t("policies.exTitle")}
        items={[
          { q: t("policies.ex1Q"), a: t("policies.ex1A") },
          {
            q: t("policies.ex2Q"),
            a: exchangeWindow ? t("policies.ex2A", { exchangeWindow }) : t("policies.ex2ANoWindow"),
          },
        ]}
      />
      <PolicyQuestions
        title={t("policies.refTitle")}
        items={[
          {
            q: t("policies.ref1Q"),
            a: refundDays ? t("policies.ref1A", { refundDays }) : t("policies.ref1ANoDays"),
          },
          { q: t("policies.ref2Q"), a: t("policies.ref2A") },
        ]}
      />
      <PolicyQuestions
        id="cancel"
        title={t("policies.canTitle")}
        items={[
          {
            q: t("policies.can1Q"),
            a: cancelWindow ? t("policies.can1A", { cancelWindow }) : t("policies.can1ANoWindow"),
          },
          ...([2, 3] as const).map((n) => ({ q: t(`policies.can${n}Q`), a: t(`policies.can${n}A`) })),
        ]}
      />
    </>
  );
}

function PrivacyV2({ t, care, updated }: { t: SapilTranslator; care: PolicyCare; updated: string | null }) {
  const lists = [
    { title: t("policies.collectTitle"), items: ([1, 2, 3, 4] as const).map((n) => t(`policies.collect${n}`)) },
    { title: t("policies.whenTitle"), items: ([1, 2, 3, 4] as const).map((n) => t(`policies.when${n}`)) },
    { title: t("policies.useTitle"), items: ([1, 2, 3, 4, 5] as const).map((n) => t(`policies.use${n}`)) },
  ];
  return (
    <>
      <section className="sp2-hero sp2-tone--mint">
        <div className="sp2-hero__text">
          <h1>
            <TwoVoice title={t("policies.privTitle")} accent={t("policies.privAccent")} broken />
          </h1>
          <p className="sp2-hero__lead sp2-hero__lead--last sp2-tone-text">{t("policies.privLead")}</p>
        </div>
        <PolicyBottle tone="mint" mark={{ kind: "lock" }} className="sp2-hero__art" />
      </section>
      <section className="sp2-cols">
        {lists.map((list) => (
          <div key={list.title}>
            <h2 className="sp2-h2 sp2-h2--32">{list.title}</h2>
            <ul>
              {list.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <section className="sp2-dark">
        <h2>
          <TwoVoice title={t("policies.safeTitle")} accent={t("policies.safeAccent")} />
        </h2>
        <ul>
          {([1, 2, 3, 4] as const).map((n) => (
            <li key={n}>{t(`policies.safe${n}`)}</li>
          ))}
        </ul>
      </section>
      <section className="sp2-cards">
        <div className="sp2-card sp2-tone--butter">
          <h2 className="sp2-h2 sp2-h2--32">{t("policies.cookiesTitle")}</h2>
          <p className="sp2-body">{t("policies.cookiesText")}</p>
          <CookieSettingsLink className="sp2-btn sp2-btn--white" />
        </div>
        <div className="sp2-card sp2-tone--pink">
          <h2 className="sp2-h2 sp2-h2--32">{t("policies.emailsTitle")}</h2>
          <p className="sp2-body sp2-tone-text">{t("policies.emailsText")}</p>
          <a href={care.emailUrl} className="sp2-btn sp2-btn--white">
            {t("policies.emailsButton")}
          </a>
        </div>
        <div className="sp2-card sp2-tone--sky">
          <h2 className="sp2-h2 sp2-h2--32">{t("policies.infoTitle")}</h2>
          <p className="sp2-body sp2-tone-text">{t("policies.infoText")}</p>
          <PolicyLink href="/account" className="sp2-btn sp2-btn--white">
            {t("policies.infoButton")}
          </PolicyLink>
        </div>
      </section>
      {updated ? <p className="sp2-updated">{t("policies.lastUpdated", { date: updated })}</p> : null}
    </>
  );
}

const CLAUSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const;

function TermsV2({ t, paths, updated }: { t: SapilTranslator; paths: MarketPolicies; updated: string | null }) {
  const returns = <PolicyLink href={policyHref(paths, "returns")}>{t("policies.linkReturnPolicy")}</PolicyLink>;
  const privacy = <PolicyLink href={policyHref(paths, "privacy")}>{t("policies.linkPrivacyPolicy")}</PolicyLink>;
  const linkFor = (n: number) => (n === 9 ? privacy : returns);
  const index = (
    <nav aria-label={t("policies.onThisPage")}>
      {CLAUSES.map((n) => (
        <a key={n} href={`#t${n}`}>
          {t(`policies.t${n}Title`)}
        </a>
      ))}
    </nav>
  );
  return (
    <>
      <section className="sp2-hero sp2-tone--lilac">
        <div className="sp2-hero__text">
          <h1>
            {t("policies.termsTitle")} <em>{t("policies.termsAccent1")}</em>
            <br />
            <em>{t("policies.termsAccent2")}</em>
          </h1>
          <p className="sp2-hero__lead sp2-hero__lead--last sp2-tone-text" style={{ maxWidth: 540 }}>
            {t("policies.termsLead")}
          </p>
        </div>
        <PolicyBottle tone="lilac" mark={{ kind: "section" }} className="sp2-hero__art" />
      </section>
      <div className="sp2-terms">
        <div className="sp2-index">
          <div className="sp2-index__title">{t("policies.onThisPage")}</div>
          {index}
        </div>
        <details className="sp2-index-fold">
          <summary>{t("policies.jumpToSection")}</summary>
          {index}
        </details>
        <div className="sp2-clauses">
          {CLAUSES.map((n) => (
            <section key={n} id={`t${n}`} className="sp2-clause">
              <h2>{t(`policies.t${n}Title`)}</h2>
              <p>{richMessage(t(`policies.t${n}Text`), { link: linkFor(n) })}</p>
            </section>
          ))}
          {updated ? (
            <p className="sp2-updated" style={{ marginTop: 24 }}>
              {t("policies.lastUpdated", { date: updated })}
            </p>
          ) : null}
        </div>
      </div>
    </>
  );
}
