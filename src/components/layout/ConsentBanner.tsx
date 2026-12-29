"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { useBottomCard } from "@/lib/layout/useBottomCard";
import {
  CONSENT_CATEGORIES,
  consentBannerNeeded,
  consentCategoriesInUse,
  getConsent,
  setConsent,
  subscribeConsent,
  subscribeConsentOpen,
  unansweredCategories,
  type ConsentChoices,
} from "@/lib/consent/consent";
import { clearTrackingQueue } from "@/lib/analytics/tracker";
import { usePolicyLinks } from "@/features/site-pages/hooks/usePolicyLinks";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";

/**
 * The cookie banner, as shoppers know it from other shops: Accept all, Reject all (equal weight),
 * and Manage choices with one switch per category (Necessary is always on). Shown until the shopper
 * chooses, and again from the footer's "Cookie settings". Only categories this site actually uses
 * are offered, and the banner does not appear at all when nothing optional is switched on.
 *
 * What each choice controls lives in `@/lib/consent`: analytics = our tracker and Google tags;
 * marketing = Insider, the Meta Pixel and personalised popups. Turning a category off after it ran reloads the page,
 * because scripts that already loaded cannot be unloaded.
 *
 * A shopper who answered before a category was switched on for their market (for example Insider
 * added later) is asked again; their earlier answers stay as they were until they change them.
 *
 * The server snapshot is "decided", so the server-rendered page and the first client render match;
 * the real answer is read from this browser right after.
 */
export function ConsentBanner() {
  // What this address loads (switchboard, ADR-005 phase E) decides which categories are asked.
  const integrations = useSiteIntegrations();
  const needed = consentBannerNeeded(integrations);
  const { analytics: analyticsUsed, marketing: marketingUsed } = consentCategoriesInUse(integrations);
  const undecidedSnapshot = useCallback(
    () =>
      needed &&
      (getConsent() === null ||
        unansweredCategories({ analytics: analyticsUsed, marketing: marketingUsed }).length > 0),
    [needed, analyticsUsed, marketingUsed],
  );
  const copy = useShopCopy();
  const locale = useShopLocale();
  // The brand's own words for this language, when it wrote some; else the usual ones.
  const ownWords = integrations.cookieBanner[locale] ?? integrations.cookieBanner[locale.split("-")[0]];
  // The market's published privacy policy (UAE-G457); none published: no "Learn more" link.
  const privacyPath = usePolicyLinks().PRIVACY;
  // The banner sits outside any brand subtree: the brand's accent comes from the page root
  // (each brand's root-tokens.css, UAE-G247), never a copy of a brand's colour here.
  const accent = "bg-brand-accent";
  // Full class names so Tailwind keeps them: the switch track in the brand colour when on.
  const switchOn = "peer-checked:bg-brand-accent";
  const undecided = useSyncExternalStore(subscribeConsent, undecidedSnapshot, () => false);
  const [reopened, setReopened] = useState(false);
  const [managing, setManaging] = useState(false);
  const [draft, setDraft] = useState<ConsentChoices>({ analytics: false, marketing: false });
  const titleId = useId();

  useEffect(
    () =>
      subscribeConsentOpen(() => {
        const current = getConsent();
        setDraft({ analytics: current?.analytics ?? false, marketing: current?.marketing ?? false });
        setManaging(true);
        setReopened(true);
      }),
    [],
  );

  // The banner takes the bottom of the screen: the chat button sits above it (owner 2026-12-12).
  const bannerRef = useRef<HTMLElement>(null);
  useBottomCard(bannerRef, "consent-banner", undecided || reopened);

  if (!undecided && !reopened) return null;

  const used = consentCategoriesInUse(integrations);
  // Everything shown in this banner counts as asked, so it is not asked again.
  const shown = CONSENT_CATEGORIES.filter((category) => used[category]);

  const save = (choices: ConsentChoices) => {
    const revoked = setConsent(choices, shown);
    if (!choices.analytics) clearTrackingQueue();
    setReopened(false);
    setManaging(false);
    if (revoked) window.location.reload();
  };

  const buttonBase = "min-h-11 cursor-pointer whitespace-nowrap rounded-full px-5 py-2.5 text-center font-medium max-sm:px-3";
  const secondary = `${buttonBase} border border-black/20`;
  const primary = `${buttonBase} ${accent} text-white`;
  const openChoices = () => {
    // A shopper asked again keeps what they chose before; a new category starts off.
    const current = getConsent();
    setDraft({ analytics: current?.analytics ?? false, marketing: current?.marketing ?? false });
    setManaging(true);
  };

  return (
    <section
      ref={bannerRef}
      role="region"
      aria-labelledby={titleId}
      data-consent-banner
      // Above the on-site banner (z-210) and popup backdrop (z-220): this choice comes first.
      // Phones: one line of words, one row of buttons and Manage choices, kept low so the page keeps
      // its first screen (UAE-G833); the full explanation is read out and shown under Manage choices.
      // Its solid lower shadow is what `below-bar-fill` does for bars that do not scroll.
      className="fixed inset-x-0 bottom-0 z-[230] max-h-[85dvh] overflow-y-auto border-t border-black/10 bg-brand-surface px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-sm text-brand-ink shadow-[0_-4px_16px_rgba(0,0,0,0.08),0_5rem_0_0_var(--brand-surface)] max-sm:px-3 max-sm:pt-2.5 max-sm:pb-[max(0.625rem,env(safe-area-inset-bottom))] max-sm:text-label"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 max-sm:gap-2">
        {/* Layout switches use arbitrary properties: Sapil's stylesheet re-emits plain utilities
            (flex-col, grid, w-full …) in a later layer, which would beat the sm: overrides. */}
        <div className="flex gap-3 [flex-direction:column] max-sm:gap-2 sm:items-center sm:justify-between sm:[flex-direction:row]">
          <p className="m-0 max-w-3xl">
            <strong id={titleId} className="font-medium">
              {ownWords?.title ?? copy("consentTitle")}
            </strong>{" "}
            <span className="opacity-80 max-sm:sr-only">{ownWords?.body ?? copy("consentBody")}</span>
            {privacyPath ? (
              <>
                {" "}
                <LocaleLink href={privacyPath} className="underline">
                  {copy("consentLearnMore")}
                </LocaleLink>
              </>
            ) : null}
          </p>
          {managing ? null : (
            // Reject all and Accept all side by side at equal width, one above the other when large text
            // needs it (UAE-G873); Manage choices under them at every width (owner, 2026-12-17).
            <div className="shrink-0 [width:100%] sm:[width:auto]">
              <div className="gap-2 [display:grid] [grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr))] sm:[grid-template-columns:repeat(2,minmax(max-content,1fr))]">
                <button
                  type="button"
                  onClick={() => save({ analytics: false, marketing: false })}
                  className={secondary}
                >
                  {copy("consentDecline")}
                </button>
                <button
                  type="button"
                  onClick={() => save({ analytics: used.analytics, marketing: used.marketing })}
                  className={primary}
                >
                  {copy("consentAccept")}
                </button>
              </div>
              <button
                type="button"
                onClick={openChoices}
                className="mx-auto min-h-11 cursor-pointer px-3 text-center font-medium underline underline-offset-4 [display:block]"
              >
                {copy("consentManage")}
              </button>
            </div>
          )}
        </div>

        {managing ? (
          <div className="flex flex-col gap-2" data-consent-choices>
            <ConsentRow
              title={copy("consentNecessaryTitle")}
              body={copy("consentNecessaryBody")}
              alwaysOnLabel={copy("consentAlwaysOn")}
            />
            {used.analytics ? (
              <ConsentRow
                title={copy("consentAnalyticsTitle")}
                body={copy("consentAnalyticsBody")}
                checked={draft.analytics}
                onChange={(analytics) => setDraft((d) => ({ ...d, analytics }))}
                switchOnClass={switchOn}
              />
            ) : null}
            {used.marketing ? (
              <ConsentRow
                title={copy("consentMarketingTitle")}
                body={copy("consentMarketingBody")}
                checked={draft.marketing}
                onChange={(marketing) => setDraft((d) => ({ ...d, marketing }))}
                switchOnClass={switchOn}
              />
            ) : null}
            <div className="gap-2 pt-1 [display:grid] [grid-template-columns:repeat(2,minmax(0,1fr))] sm:justify-end sm:[display:flex]">
              <button
                type="button"
                onClick={() => save({ analytics: false, marketing: false })}
                className={secondary}
              >
                {copy("consentDecline")}
              </button>
              <button
                type="button"
                onClick={() =>
                  save({
                    analytics: used.analytics && draft.analytics,
                    marketing: used.marketing && draft.marketing,
                  })
                }
                className={`${secondary} [grid-column:span_2/span_2] [order:9] sm:[order:0]`}
              >
                {copy("consentSave")}
              </button>
              <button
                type="button"
                onClick={() => save({ analytics: used.analytics, marketing: used.marketing })}
                className={primary}
              >
                {copy("consentAccept")}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function ConsentRow(props: {
  title: string;
  body: string;
  checked?: boolean;
  onChange?: (value: boolean) => void;
  alwaysOnLabel?: string;
  switchOnClass?: string;
}) {
  const id = useId();
  const fixed = props.onChange === undefined;
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-black/10 px-3 py-2.5">
      <div>
        <label htmlFor={fixed ? undefined : id} className="font-medium">
          {props.title}
        </label>
        <p className="m-0 opacity-80">{props.body}</p>
      </div>
      {fixed ? (
        <span className="shrink-0 text-xs opacity-70">{props.alwaysOnLabel}</span>
      ) : (
        // A real checkbox (keyboard, screen readers, label click) drawn as an on/off toggle.
        <span className="relative inline-flex shrink-0 items-center">
          <input
            id={id}
            type="checkbox"
            role="switch"
            aria-checked={props.checked}
            checked={props.checked}
            onChange={(event) => props.onChange?.(event.target.checked)}
            className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
          />
          <span
            aria-hidden
            className={`h-6 w-11 rounded-full bg-black/20 transition-colors ${props.switchOnClass ?? ""} peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-current`}
          />
          <span
            aria-hidden
            className="pointer-events-none absolute start-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5 rtl:peer-checked:-translate-x-5"
          />
        </span>
      )}
    </div>
  );
}
