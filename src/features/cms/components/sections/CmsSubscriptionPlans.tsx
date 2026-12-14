"use client";

import { useContext } from "react";
import { QueryClientContext } from "@tanstack/react-query";

import { LandingPlans, type LandingPlanCard } from "@/features/home/components/landing/LandingPlans";
import { listSubscriptionPlans } from "@/features/subscriptions/api/subscription.api";
import { subscriptionKeys } from "@/features/subscriptions/api/subscription.keys";
import { SubscriptionErrorNotice } from "@/features/subscriptions/components/SubscriptionStates";
import {
  programNameFrom,
  useSubscriptionSettings,
} from "@/features/subscriptions/hooks/useSubscriptionContext";
import type { PublicSubscriptionPlan } from "@/features/subscriptions/types/subscription.types";
import { subscriptionPriceLines } from "@/features/subscriptions/utils/subscriptionRules";
import { useApiQuery } from "@/lib/api/queryHooks";
import { brandFeatureEnabled } from "@/lib/brand/features";
import { formatMoney } from "@/lib/format/money";
import type { Translator } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { pageContainer } from "@/styles/siteChrome";

import type { CmsLinkContext } from "../../utils/resolveCmsLink";

/** Editor wording for one plan's card, matched to the live plan by its plan code. */
type CmsPlanPick = {
  planCode?: string;
  description?: string | null;
  benefits?: string[] | null;
  featured?: boolean;
  badgeLabel?: string | null;
  ctaLabel?: string | null;
};

/** Every live plan of the market, or only the chosen ones in the chosen order. */
export type CmsPlanSelection = "ALL_LIVE" | "CHOSEN";

export type CmsSubscriptionPlansData = {
  eyebrow?: string | null;
  heading?: string | null;
  description?: string | null;
  planSelection?: CmsPlanSelection;
  /**
   * ALL_LIVE: optional wording for some plans. CHOSEN: the plans to show, in order.
   * Names, prices and links always come from the plan.
   */
  plans?: CmsPlanPick[];
};

type Props = {
  data: CmsSubscriptionPlansData;
  linkContext?: CmsLinkContext;
};

function intervalLabel(unit: string | null | undefined, t: Translator): string | null {
  // Plans are monthly (the only interval the subscription service has).
  return unit === "MONTH" ? t("landing.plans.perMonth") : null;
}

function text(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function codeOf(pick: CmsPlanPick): string | null {
  return text(pick.planCode);
}

/**
 * The live plans the section shows, in order: all of them (ALL_LIVE), or only the chosen
 * ones that are live in this market, in the editor's order (CHOSEN).
 */
function plansToShow(
  plans: PublicSubscriptionPlan[],
  picks: readonly CmsPlanPick[],
  selection: CmsPlanSelection,
): PublicSubscriptionPlan[] {
  if (selection !== "CHOSEN") return plans;
  const byCode = new Map(plans.map((plan) => [plan.planCode, plan]));
  return picks.flatMap((pick) => {
    const code = codeOf(pick);
    const plan = code ? byCode.get(code) : undefined;
    return plan ? [plan] : [];
  });
}

/**
 * Live plan cards for the market: the price is the monthly total the
 * subscription pages charge (fragrance plus shipping), never an editor's
 * number; the editor's wording (description, benefits, badge, button) is
 * merged in by plan code.
 */
export function toLandingPlanCards(
  plans: PublicSubscriptionPlan[],
  t: Translator,
  picks: readonly CmsPlanPick[] = [],
  selection: CmsPlanSelection = "ALL_LIVE",
): LandingPlanCard[] {
  const shown = plansToShow(plans, picks, selection).flatMap((plan) => {
    const price = subscriptionPriceLines(plan, t);
    return price.available ? [{ plan, price }] : [];
  });
  return shown.map(({ plan, price }, index) => {
    const cms = picks.find((item) => codeOf(item) === plan.planCode);
    const featured = cms?.featured ?? (shown.length > 2 && index === 1);
    // The editor's benefits replace the plan's own box line and highlights (what the plan
    // pages list); without them the card says only what the plan really gives.
    const editorBenefits = (cms?.benefits ?? []).map((item) => item.trim()).filter(Boolean);
    const planLines = [plan.boxContents ?? "", ...(plan.highlights ?? [])].map((item) => item.trim()).filter(Boolean);
    const benefits = editorBenefits.length ? editorBenefits : planLines;
    return {
      id: plan.planCode,
      name: plan.name,
      displayPrice: formatMoney(price.totalAmount, plan.currencyCode),
      billingIntervalLabel: intervalLabel(plan.intervalUnit, t),
      description: text(cms?.description) ?? plan.description,
      benefits: benefits.length ? benefits : null,
      featured,
      badgeLabel: featured ? text(cms?.badgeLabel) ?? t("landing.plans.popular") : text(cms?.badgeLabel),
      ctaLabel: text(cms?.ctaLabel) ?? t("landing.plans.start"),
      href: `/subscriptions/${encodeURIComponent(plan.planCode)}`,
    };
  });
}

function LiveSubscriptionPlans({ data }: { data: CmsSubscriptionPlansData }) {
  const t = useShopCopy();
  const settings = useSubscriptionSettings();
  const open = settings.status === "ready" && settings.settings.enabled;
  const zoneCode = settings.status === "ready" ? settings.market.zoneCode : "";
  const plans = useApiQuery(subscriptionKeys.plans(zoneCode), () => listSubscriptionPlans(zoneCode), {
    enabled: open,
  });
  // A market that does not sell subscriptions shows no plans section at all.
  if (settings.status === "pending" || settings.status === "unavailable") return null;
  if (settings.status === "error" || plans.isError) {
    return (
      <section aria-label={t("landing.plans.label")}>
        <div className={pageContainer}>
          <SubscriptionErrorNotice
            error={settings.status === "error" ? settings.error : plans.error}
            fallback={t("subs.club.plansFailed")}
            onRetry={settings.status === "error" ? settings.retry : () => void plans.refetch()}
          />
        </div>
      </section>
    );
  }
  if (!open || !plans.isSuccess) return null;
  const cards = toLandingPlanCards(plans.data, t, data.plans ?? [], data.planSelection ?? "ALL_LIVE");
  if (!cards.length) return null;

  return (
    <LandingPlans
      // Not set by the editor: the programme's name (or the neutral wording).
      eyebrowText={data.eyebrow === undefined ? programNameFrom(settings, t) : data.eyebrow}
      heading={data.heading}
      description={data.description}
      plans={cards}
      editorialPricingOnly={false}
    />
  );
}

/**
 * CMS "Subscription plans" section. Rendered only when this brand's build
 * carries the subscription storefront and the market's subscription setting
 * is on; otherwise it shows nothing (its links would lead nowhere).
 */
export function CmsSubscriptionPlans({ data }: Props) {
  const t = useShopCopy();
  const queryClient = useContext(QueryClientContext);
  if (!brandFeatureEnabled("subscriptions")) return null;
  if (!queryClient) return <section aria-label={t("landing.plans.label")} />;
  return <LiveSubscriptionPlans data={data} />;
}
