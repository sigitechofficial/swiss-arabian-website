"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { filterPlanProducts, type PlanProductFilter } from "../utils/planProductFilters";
import { PlanProductFilters } from "./PlanProductFilters";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useLocaleRouter } from "@/lib/i18n/useLocaleRouter";

import { PageLoading } from "@/components/ui/PageLoading";
import { CardScent } from "@/features/home/components/landing/CardScent";
import { LandingHero } from "@/features/home/components/landing/LandingHero";
import { useApiQuery } from "@/lib/api/queryHooks";
import { localizeHref } from "@/lib/i18n/localePath";
import type { MessageKey, Translator } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useAuthStore } from "@/stores/useAuthStore";

import { getMySubscription, listPlanProducts, listSubscriptionPlans } from "../api/subscription.api";
import { subscriptionKeys } from "../api/subscription.keys";
import type { PublicSubscriptionPlan, SubscriptionAudience, SubscriptionSelectionMode } from "../types/subscription.types";
import {
  audienceChangeNotice,
  retainAudienceSelections,
  subscriptionPriceLines,
} from "../utils/subscriptionRules";
import { subscriptionCheckoutPath } from "../utils/subscriptionCheckout";
import { isSubscriptionFeatureDisabled } from "../utils/subscriptionErrors";
import { formatMoney } from "@/lib/format/money";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import {
  SubscriptionErrorNotice,
  SubscriptionSignupGate,
  SubscriptionsNotOffered,
  type SubscriptionSignupContext,
} from "./SubscriptionStates";
import { SizedImage } from "@/components/ui/SizedImage";
import { tileGround, photoCorner } from "@/styles/productCard";

/** The list to pick fragrances from: also the address (`#favourite-12`) sign-in returns to with none picked. */
const PICKER_ID = "favourite-12";
const STICKY_TOP = "top-[calc(var(--site-header-h,9.25rem)+1rem)]";
const PANEL_MAX = "max-h-[calc(100vh-var(--site-header-h,9.25rem)-2rem)]";
/** The plan just picked: its page opens as a new page, so its card takes the keyboard focus back there. */
const PICKED_PLAN_KEY = "sa-sub-picked-plan";
const TINTS = ["#8c4435", "#6d3428", "#b98a4b", "#5b5148", "#a75a49", "#2c241d"];

function PlanCardPrice({ plan, t }: { plan: PublicSubscriptionPlan; t: Translator }) {
  const price = subscriptionPriceLines(plan, t);
  if (!price.available) {
    return <span className="text-[length:var(--fs-body)] text-[var(--ink-2,#5b5148)]">{price.message}</span>;
  }
  return (
    <>
      <span className="text-[length:var(--fs-body)] font-medium whitespace-nowrap text-[var(--ink,#241f1b)]">{price.perMonth}</span>
      {plan.boxContents ? <span dir="auto" className="text-[length:var(--fs-body)] text-[var(--ink-2,#5b5148)]">{plan.boxContents}</span> : null}
      <span className="text-[length:var(--fs-small)] text-[var(--ink-2,#5b5148)]">{price.shippingNote}</span>
    </>
  );
}

/**
 * What customers of this market may do themselves, as one sentence (subscription settings).
 * Cancelling is always possible; pause and skip only where the market allows them.
 */
function selfServiceLine(plan: PublicSubscriptionPlan, t: Translator): string {
  const pause = plan.selfService?.pause === true;
  const skip = plan.selfService?.skip === true;
  if (pause && skip) return t("subs.club.selfPauseSkip");
  if (pause) return t("subs.club.selfPause");
  if (skip) return t("subs.club.selfSkip");
  return t("subs.club.selfCancel");
}

function tintFor(name: string): string {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) hash = (hash + name.charCodeAt(index)) % TINTS.length;
  return TINTS[hash] ?? TINTS[0];
}

function Bottle({ tint, className }: { tint: string; className?: string }) {
  return (
    <svg className={className} width="74" height="150" viewBox="0 0 74 150" aria-hidden="true">
      <rect x="27" y="2" width="20" height="22" rx="3" fill="var(--gold, #b98a4b)" />
      <rect x="31" y="24" width="12" height="12" fill="var(--ink-2, #5b5148)" />
      <rect x="5" y="36" width="64" height="110" rx="12" fill="none" stroke="var(--gold, #b98a4b)" strokeWidth="2" />
      <rect x="11" y="72" width="52" height="68" rx="8" fill={tint} />
    </svg>
  );
}

function draftChoices(raw: string): { mode: "choose" | "surprise"; selected: string[] } {
  if (!raw) return { mode: "surprise", selected: [] };
  try {
    const parsed = JSON.parse(raw) as { mode?: string; selected?: unknown };
    const selected = Array.isArray(parsed.selected)
      ? parsed.selected.filter((id): id is string => typeof id === "string")
      : [];
    return { mode: parsed.mode === "QUEUE" ? "choose" : "surprise", selected };
  } catch {
    return { mode: "surprise", selected: [] };
  }
}

function genderFromDraft(raw: string): "men" | "women" | null {
  if (!raw) return null;
  try {
    const audience = (JSON.parse(raw) as { audience?: string }).audience;
    if (audience === "MEN") return "men";
    if (audience === "WOMEN") return "women";
  } catch {
    return null;
  }
  return null;
}

function Check() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--gold,#b98a4b)]">
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

/**
 * The plans page (and one plan's page with `lockedPlanCode`). Rendered only
 * while the address's market sells subscriptions (admin setting); its market,
 * queue limit and programme name come from that market's settings.
 */
export function SubscriptionsPageView({ lockedPlanCode }: { lockedPlanCode?: string } = {}) {
  return (
    <SubscriptionSignupGate
      wrap={(node) => (
        <div className="bg-[var(--cream,#faf6ee)] text-[var(--ink,#241f1b)]">
          <div className="mx-auto max-w-[900px] px-6 py-24">{node}</div>
        </div>
      )}
    >
      {(context) => <SubscriptionsPage lockedPlanCode={lockedPlanCode} context={context} />}
    </SubscriptionSignupGate>
  );
}

function SubscriptionsPage({
  lockedPlanCode,
  context,
}: {
  lockedPlanCode?: string;
  context: SubscriptionSignupContext;
}) {
  const t = useShopCopy();
  // Keeps the page language on every navigation (/ar/subscriptions → /ar/subscriptions/CODE).
  const router = useLocaleRouter();
  const modeIdPrefix = useId();
  const pathname = usePathname() || "/";
  const zoneCode = context.market.zoneCode;
  const QUEUE_LIMIT = context.settings.queueLimit;
  const programName = context.programName;
  const authed = useAuthStore((state) => state.isAuthenticated);
  const bootstrapped = useAuthStore((state) => state.bootstrapped);
  const [pickedCode] = useState<string | null>(lockedPlanCode ?? null);
  const [genderChoice, setGenderChoice] = useState<"men" | "women" | null>(null);
  const [choicePlan, setChoicePlan] = useState("");
  const [modeChoice, setModeChoice] = useState<"choose" | "surprise" | null>(null);
  const [queueChoice, setQueueChoice] = useState<string[] | null>(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [monthsOpen, setMonthsOpen] = useState(false);
  // Below lg the months list is a sheet over the page (UAE-G715); wider, it sits in the page.
  const monthsIsSheet = !useMediaQuery("(min-width: 1024px)");
  const [audienceRemoved, setAudienceRemoved] = useState(0);
  const [scrollNonce, setScrollNonce] = useState(0);
  const pendingScroll = useRef<string | null>(null);
  const plans = useApiQuery(subscriptionKeys.plans(zoneCode), () => listSubscriptionPlans(zoneCode), {
    enabled: Boolean(zoneCode),
  });
  const published = plans.data ?? [];
  const active = lockedPlanCode
    ? published.find((plan) => plan.planCode === lockedPlanCode) ?? null
    : published.find((plan) => plan.planCode === pickedCode) ?? published[0];
  const activePlanCode = active?.planCode ?? "";
  // The unpaid sign-up this tab already started for the plan: both pages continue it.
  const storedAgreementId = useSyncExternalStore(
    () => () => {},
    () => (activePlanCode ? sessionStorage.getItem(`sa-sub-agreement:${activePlanCode}`) ?? "" : ""),
    () => "",
  );
  const [releasedAgreement, setReleasedAgreement] = useState(false);
  const savedAgreement = useApiQuery(
    subscriptionKeys.detail(storedAgreementId, zoneCode),
    () => getMySubscription(storedAgreementId, zoneCode),
    { enabled: Boolean(storedAgreementId && zoneCode && authed && !releasedAgreement) },
  );
  const agreementId =
    releasedAgreement || (authed && savedAgreement.data?.status !== "PENDING_ACTIVATION")
      ? ""
      : storedAgreementId;
  const storedDraft = useSyncExternalStore(
    () => () => {},
    () => (activePlanCode ? sessionStorage.getItem(`sa-sub-draft:${activePlanCode}`) ?? "" : ""),
    () => "",
  );
  const storedGender = genderFromDraft(storedDraft);
  // Both pages continue straight to checkout, so Back from it finds the mode and picks again here.
  const restored = draftChoices(storedDraft);
  const queue = queueChoice ?? restored.selected;
  const gender =
    genderChoice && choicePlan === activePlanCode ? genderChoice : (storedGender ?? "men");
  const audience: SubscriptionAudience = gender === "men" ? "MEN" : "WOMEN";
  // Surprise is offered only for audiences with a published year (the server refuses the others
  // at sign-up): otherwise the shopper picks their own.
  const surpriseOffered = active ? active.surpriseAudiences.includes(audience) : true;
  const mode = surpriseOffered ? (modeChoice ?? restored.mode) : "choose";
  // Release a stored agreement the server no longer has pending (decided
  // during render; the flag keeps the decision once the query is disabled).
  const agreementFinished =
    Boolean(storedAgreementId && authed) &&
    (savedAgreement.isError ||
      (savedAgreement.isSuccess && savedAgreement.data.status !== "PENDING_ACTIVATION"));
  if (agreementFinished && !releasedAgreement) setReleasedAgreement(true);
  useEffect(() => {
    if (releasedAgreement && activePlanCode) {
      sessionStorage.removeItem(`sa-sub-agreement:${activePlanCode}`);
    }
  }, [releasedAgreement, activePlanCode]);

  const products = useApiQuery(
    subscriptionKeys.products(active?.planCode ?? "", zoneCode, audience),
    () => listPlanProducts(active!.planCode, zoneCode, audience),
    { enabled: Boolean(zoneCode && active && mode === "choose") },
  );

  // P1: the plan's list narrowed by the search box, a family and the sort; picks are kept.
  const [pickerFilter, setPickerFilter] = useState<Omit<PlanProductFilter, "search">>({ family: "", sort: "featured" });
  const visible = useMemo(
    () => filterPlanProducts(products.data ?? [], { ...pickerFilter, search }),
    [products.data, search, pickerFilter],
  );

  const retained = products.isSuccess && products.data
    ? retainAudienceSelections(queue, products.data.map((item) => item.variantId))
    : { selected: queue, removed: 0 };
  const shownQueue = retained.selected;
  const audienceNotice = audienceChangeNotice(audienceRemoved || retained.removed, t);

  // Picks not offered for the new audience are dropped once and the count is
  // kept for the notice (after this the retained queue removes nothing).
  if (retained.removed > 0) {
    setAudienceRemoved(retained.removed);
    setQueueChoice(retained.selected);
  }

  useEffect(() => {
    const id = pendingScroll.current;
    if (!id) return;
    pendingScroll.current = null;
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [mode, scrollNonce]);

  // Back from sign-in with nothing picked (`#favourite-12`): the list shows only after the plans
  // load, too late for the browser's own jump to it.
  const openedAtPicker = useRef(false);
  const pickerOnScreen = Boolean(active) && mode === "choose" && !agreementId;
  useEffect(() => {
    if (!pickerOnScreen || openedAtPicker.current) return;
    openedAtPicker.current = true;
    if (window.location.hash !== `#${PICKER_ID}`) return;
    document.getElementById(PICKER_ID)?.scrollIntoView({ block: "start" });
  }, [pickerOnScreen]);

  // Opened at the plans (`#plans`, the account's "New subscription"): the page above them is still
  // loading when the browser jumps, so the jump lands short; go to them once they are shown.
  const openedAtPlans = useRef(false);
  const plansShown = !plans.isLoading;
  useEffect(() => {
    if (!plansShown || openedAtPlans.current) return;
    openedAtPlans.current = true;
    if (window.location.hash !== "#plans") return;
    document.getElementById("plans")?.scrollIntoView({ block: "start" });
  }, [plansShown]);

  // The picked plan's page is a new page: give the focus back to the card the shopper just used.
  const plansRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!plansShown) return;
    const picked = sessionStorage.getItem(PICKED_PLAN_KEY);
    sessionStorage.removeItem(PICKED_PLAN_KEY);
    if (!picked || picked !== lockedPlanCode) return;
    plansRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }, [plansShown, lockedPlanCode]);

  function scrollToSection(id: string) {
    pendingScroll.current = id;
    setScrollNonce((current) => current + 1);
  }

  function pickMode(value: "choose" | "surprise") {
    if (value === "choose") pendingScroll.current = PICKER_ID;
    setModeChoice(value);
    if (value === "choose") setScrollNonce((current) => current + 1);
  }

  function rememberDraft(planCode: string, selected: string[]) {
    const selectionMode: SubscriptionSelectionMode = mode === "surprise" ? "SURPRISE" : "QUEUE";
    sessionStorage.setItem(
      `sa-sub-draft:${planCode}`,
      JSON.stringify({ mode: selectionMode, selected, audience }),
    );
  }

  function selectPlan(planCode: string) {
    if (planCode === activePlanCode) return;
    const selectionMode: SubscriptionSelectionMode = mode === "surprise" ? "SURPRISE" : "QUEUE";
    sessionStorage.setItem(
      `sa-sub-draft:${planCode}`,
      JSON.stringify({ mode: selectionMode, selected: [], audience: "MEN" }),
    );
    sessionStorage.setItem(PICKED_PLAN_KEY, planCode);
    // The plan's page shows the same section: stay at it instead of jumping to the top.
    router.push(`/subscriptions/${encodeURIComponent(planCode)}`, { scroll: false });
  }

  function toggleFragrance(variantId: string) {
    const eligible = products.data?.map((item) => item.variantId) ?? [];
    const base = eligible.length > 0 ? retainAudienceSelections(queue, eligible).selected : queue;
    const next = base.includes(variantId)
      ? base.filter((id) => id !== variantId)
      : base.length >= QUEUE_LIMIT
        ? base
        : [...base, variantId];
    setQueueChoice(next);
  }

  const activePrice = active ? subscriptionPriceLines(active, t) : null;
  const price = active && activePrice?.available ? formatMoney(activePrice.totalAmount, active.currencyCode) : "";

  // Continue waits for what decides where it goes and what it carries: the sign-in (else a signed-in
  // shopper is sent to the login form), an unpaid sign-up to continue, and the audience's list (else
  // picks this audience may not have are sent).
  const canContinue =
    Boolean(activePrice?.available) &&
    bootstrapped &&
    !(authed && savedAgreement.isLoading) &&
    (Boolean(agreementId) || mode === "surprise" || shownQueue.length === 0 || products.isSuccess);

  function continueWithPlan() {
    if (!active || !canContinue) return;
    const selected = mode === "surprise" ? [] : shownQueue;
    rememberDraft(active.planCode, selected);
    const checkoutPath = subscriptionCheckoutPath(active.planCode, agreementId || null);
    const nothingPicked = !agreementId && mode === "choose" && selected.length < 1;
    if (!authed) {
      // Checkout has no list to pick from, so with nothing picked sign-in returns to the plan's list.
      const returnPath = nothingPicked ? `/subscriptions/${encodeURIComponent(active.planCode)}#${PICKER_ID}` : checkoutPath;
      router.push(`/login?returnTo=${encodeURIComponent(localizeHref(returnPath, pathname))}`);
      return;
    }
    if (nothingPicked) {
      setError(t("subs.rule.addOne"));
      return;
    }
    setError(null);
    router.push(checkoutPath);
  }

  const genderLabel = gender === "men" ? t("subs.club.forHim") : t("subs.club.forHer");
  // Only what this plan and this market really give: the plan's own box line and highlights
  // (admin), then what customers may do themselves here (settings). No fixed promises.
  const summaryLines = active
    ? [...(active.boxContents ? [active.boxContents] : []), ...(active.highlights ?? []), selfServiceLine(active, t)]
    : [];
  const remaining = QUEUE_LIMIT - shownQueue.length;
  const queueFull = shownQueue.length >= QUEUE_LIMIT;
  const continueLabel = queueFull
    ? t("subs.club.continueCheckout")
    : shownQueue.length === 0
      ? t("subs.club.chooseYour12", { limit: QUEUE_LIMIT })
      : t("subs.club.continueWith", { count: shownQueue.length });
  const ring = 2 * Math.PI * 30;
  const dash = `${((ring * shownQueue.length) / QUEUE_LIMIT).toFixed(1)} ${ring.toFixed(1)}`;

  if (plans.isError && isSubscriptionFeatureDisabled(plans.error)) {
    // The market's setting was switched off after the page loaded.
    return (
      <div className="bg-[var(--cream,#faf6ee)] text-[var(--ink,#241f1b)]">
        <div className="mx-auto max-w-[900px] px-6 py-24">
          <SubscriptionsNotOffered programName={programName} />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[var(--cream,#faf6ee)] text-[var(--ink,#241f1b)]">
      <LandingHero
        headingLevel="h1"
        eyebrow={t("subs.club.eyebrow", { program: programName })}
        title={t("subs.club.title")}
        lead={t("subs.club.lead", { limit: QUEUE_LIMIT })}
        desktopImage="/assets/storefront/banner-shaghaf-powder.jpg"
        primaryCta={{ href: "#plans", label: active ? t("subs.club.startFor", { price }) : t("subs.club.seePlans") }}
        secondaryCta={{ href: "#how", label: t("subs.club.howItWorks") }}
      />

      <section className="mx-auto max-w-[1240px] px-6 pt-24 pb-10" aria-labelledby="why">
        <div className="mb-14 flex flex-col items-center gap-3 text-center">
          <p className="text-[length:var(--fs-eyebrow)] font-semibold tracking-[var(--tracking-wide)] text-[var(--copper,#8c4435)] uppercase">{t("subs.club.whyEyebrow")}</p>
          <h2 id="why" className="m-0 font-[family-name:var(--font-display)] text-[length:var(--fs-h2)] leading-[1.1] font-medium">{t("subs.club.whyTitle")}</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            [t("subs.club.why1Title"), t("subs.club.why1Body")],
            [t("subs.club.why2Title"), active ? t("subs.club.why2BodyPrice", { price }) : t("subs.club.why2Body")],
            [t("subs.club.why3Title"), t("subs.club.why3Body")],
          ].map(([title, body]) => (
            <article key={title} className="flex flex-col gap-4 rounded-[20px] border border-[var(--line,#d9ccb4)] bg-white px-8 py-9">
              <div className="grid size-14 place-items-center rounded-full bg-[var(--cream-2,#f3ebda)] text-[var(--copper,#8c4435)]">
                <Check />
              </div>
              <h3 className="m-0 font-[family-name:var(--font-display)] text-[length:var(--fs-h3)] font-medium">{title}</h3>
              <p className="m-0 text-[length:var(--fs-body)] leading-[var(--leading-body)] text-[var(--ink-2,#5b5148)]">{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="how" className="mx-auto max-w-[1240px] px-6 pt-16 pb-24" aria-labelledby="how-h">
        <div className="mb-14 flex flex-col items-center gap-3 text-center">
          <p className="text-[length:var(--fs-eyebrow)] font-semibold tracking-[var(--tracking-wide)] text-[var(--copper,#8c4435)] uppercase">{t("subs.club.howItWorks")}</p>
          <h2 id="how-h" className="m-0 font-[family-name:var(--font-display)] text-[length:var(--fs-h2)] leading-[1.1] font-medium">{t("subs.club.howTitle")}</h2>
        </div>
        <ol className="m-0 grid list-none gap-10 p-0 md:grid-cols-3">
          {[
            ["01", t("subs.club.step1Title"), t("subs.club.step1Body", { limit: QUEUE_LIMIT })],
            ["02", t("subs.club.step2Title"), t("subs.club.step2Body")],
            ["03", t("subs.club.step3Title"), t("subs.club.step3Body")],
          ].map(([number, title, body]) => (
            <li key={number} className="flex flex-col gap-3.5 border-t-2 border-[var(--ink,#241f1b)] pt-6">
              <div className="font-[family-name:var(--font-display)] text-[length:var(--fs-h1)] leading-none text-[var(--copper,#8c4435)]">{number}</div>
              <h3 className="m-0 text-[length:var(--fs-h4)] font-semibold">{title}</h3>
              <p className="m-0 text-[length:var(--fs-body)] leading-[var(--leading-body)] text-[var(--ink-2,#5b5148)]">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="plans" className="bg-[var(--cream-2,#f3ebda)] px-6 py-24" aria-labelledby="plans-h">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-start gap-12">
          <div className="flex min-w-0 flex-1 basis-[420px] flex-col gap-8">
            <div className="flex flex-col gap-3">
              <p className="text-[length:var(--fs-eyebrow)] font-semibold tracking-[var(--tracking-wide)] text-[var(--copper,#8c4435)] uppercase">{t("subs.club.subscribeNow")}</p>
              <h2 id="plans-h" className="m-0 font-[family-name:var(--font-display)] text-[length:var(--fs-h2)] leading-[1.1] font-medium">{t("subs.club.setupTitle")}</h2>
            </div>

            {plans.isLoading ? <PageLoading shape="grid" label={t("subs.club.loadingPlans")} /> : null}
            {plans.isError ? (
              <SubscriptionErrorNotice
                error={plans.error}
                fallback={t("subs.club.plansFailed")}
                onRetry={() => void plans.refetch()}
              />
            ) : null}
            {plans.isSuccess && published.length === 0 ? (
              <p className="text-[length:var(--fs-body)]">{t("subs.club.noPlans")}</p>
            ) : null}

            {lockedPlanCode && plans.isSuccess && !active ? (
              <p className="text-[length:var(--fs-body)]" role="alert">{t("subs.club.planUnavailable")}</p>
            ) : null}

            {published.length > 1 ? (
              <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
                <legend className="mb-3 p-0 text-[length:var(--fs-body)] font-semibold">{t("subs.club.whichPlan")}</legend>
                <div ref={plansRef} className="grid gap-3 sm:grid-cols-2 sm:[&>:last-child:nth-child(odd)]:col-span-2">
                  {published.map((plan) => {
                    const selected = plan.planCode === active?.planCode;
                    return (
                      <button
                        key={plan.planCode}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => selectPlan(plan.planCode)}
                        className={`flex min-h-24 flex-col gap-1.5 rounded-2xl px-5 py-4 text-start ${selected ? "border-2 border-[var(--ink,#241f1b)] bg-white" : "border-2 border-[var(--line,#d9ccb4)] bg-[var(--cream,#faf6ee)]"}`}
                      >
                        <span dir="auto" className="text-[length:var(--fs-body-lg)] font-semibold">{plan.name}</span>
                        {/* U73: the monthly total once (never split across lines), then what it holds for delivery. */}
                        <PlanCardPrice plan={plan} t={t} />
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}

            <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
              <legend className="mb-3 p-0 text-[length:var(--fs-body)] font-semibold">{t("subs.club.fragranceType")}</legend>
              <div className="grid max-w-[420px] grid-cols-2 gap-1.5 rounded-full border border-[var(--line,#d9ccb4)] bg-white p-1.5">
                {(["men", "women"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={gender === option}
                    onClick={() => {
                      setChoicePlan(activePlanCode);
                      setGenderChoice(option);
                      setAudienceRemoved(0);
                    }}
                    className={`min-h-12 rounded-full text-[length:var(--fs-body)] ${gender === option ? "bg-[var(--ink,#241f1b)] font-semibold text-[var(--cream,#faf6ee)]" : "bg-transparent font-medium text-[var(--ink-2,#5b5148)]"}`}
                  >
                    {option === "men" ? t("subs.audience.men") : t("subs.audience.women")}
                  </button>
                ))}
              </div>
              {audienceNotice ? (
                <p className="m-0 text-label text-[var(--ink-2,#5b5148)]" role="status">
                  {audienceNotice}
                </p>
              ) : null}
            </fieldset>

            <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
              <legend className="mb-3 p-0 text-[length:var(--fs-body)] font-semibold">{t("subs.club.howPick")}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {(
                  [
                    ["surprise", "subs.club.surpriseTitle", "subs.club.surpriseText"],
                    ["choose", "subs.club.chooseTitle", "subs.club.chooseText"],
                  ] as const satisfies readonly (readonly [string, MessageKey, MessageKey])[]
                ).map(([value, titleKey, descriptionKey]) => {
                  const title = t(titleKey, { limit: QUEUE_LIMIT });
                  const unavailable = value === "surprise" && !surpriseOffered;
                  const description = unavailable ? t("subs.club.surpriseNotOffered") : t(descriptionKey);
                  const selected = mode === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={selected}
                      disabled={unavailable}
                      // Name is the short title; the explanation is a description.
                      aria-labelledby={`${modeIdPrefix}-${value}-title`}
                      aria-describedby={`${modeIdPrefix}-${value}-description`}
                      onClick={() => pickMode(value as "choose" | "surprise")}
                      className={`flex min-h-24 flex-col gap-1.5 rounded-2xl px-5 py-4 text-start disabled:cursor-not-allowed disabled:opacity-60 ${selected ? "border-2 border-[var(--ink,#241f1b)] bg-white" : "border-2 border-[var(--line,#d9ccb4)] bg-[var(--cream,#faf6ee)]"}`}
                    >
                      <span id={`${modeIdPrefix}-${value}-title`} className="text-[length:var(--fs-body-lg)] font-semibold">{title}</span>
                      <span id={`${modeIdPrefix}-${value}-description`} className="text-label leading-normal text-[var(--ink-2,#5b5148)]">{description}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>

          {active ? (
            <div className="flex min-w-0 flex-1 basis-[360px] flex-col gap-5 rounded-3xl bg-[var(--ink,#241f1b)] px-9 py-10 text-[var(--cream,#faf6ee)]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[length:var(--fs-eyebrow)] font-semibold tracking-[var(--tracking-wide)] text-[var(--gold,#b98a4b)] uppercase">{t("subs.club.monthlyPlan")}</span>
                <span className="rounded-full border border-white/20 px-3 py-1.5 text-[length:var(--fs-small)]">{genderLabel}</span>
              </div>
              {/* "/ month" wraps under the price when the card is narrow (it overflowed in Arabic). */}
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="font-[family-name:var(--font-display)] text-[length:var(--fs-h1)] leading-none whitespace-nowrap">{activePrice?.available ? formatMoney(activePrice.totalAmount, active.currencyCode) : "—"}</span>
                <span className="text-[length:var(--fs-body)] whitespace-nowrap text-[var(--sand,#ece0c9)]">{t("subs.perMonth")}</span>
              </div>
              <p dir="auto" className="m-0 text-[length:var(--fs-body)] text-[var(--sand,#ece0c9)]">{active.name}</p>
              {/* F11: the plan's own description (in the shopper's language, F6). */}
              {active.description ? (
                <p dir="auto" className="m-0 text-[length:var(--fs-small)] leading-relaxed whitespace-pre-line text-[var(--sand,#ece0c9)]/80">{active.description}</p>
              ) : null}
              <p className="m-0 text-[length:var(--fs-body)] text-[var(--sand,#ece0c9)]">
                {activePrice?.available ? activePrice.shippingNote : activePrice?.message}
              </p>
              <ul className="m-0 flex list-none flex-col gap-3 p-0 text-[length:var(--fs-body)] text-[var(--sand,#ece0c9)]">
                {summaryLines.map((line) => (
                  <li key={line} className="flex items-start gap-3"><Check /><span dir="auto">{line}</span></li>
                ))}
              </ul>
              {lockedPlanCode && !agreementId && bootstrapped && !authed ? (
                // Saves the audience and mode chosen here before sign-in, so they reach checkout.
                <button
                  type="button"
                  onClick={continueWithPlan}
                  disabled={!canContinue}
                  className="mt-2 flex min-h-14 items-center justify-center rounded-full bg-[var(--gold,#b98a4b)] text-[length:var(--fs-body-lg)] font-semibold text-[var(--ink,#241f1b)]"
                >
                  {t("subs.club.signIn")}
                </button>
              ) : null}
              {error ? (
                <p className="m-0 text-label text-[var(--sand,#ece0c9)]" role="alert">{error}</p>
              ) : null}
              {!(lockedPlanCode && bootstrapped && !authed) ? (
                <button
                  type="button"
                  onClick={() => {
                    if (!agreementId && mode === "choose" && shownQueue.length === 0) {
                      scrollToSection(PICKER_ID);
                      return;
                    }
                    continueWithPlan();
                  }}
                  disabled={!canContinue}
                  className="mt-2 flex min-h-14 items-center justify-center rounded-full bg-[var(--gold,#b98a4b)] text-[length:var(--fs-body-lg)] font-semibold whitespace-nowrap text-[var(--ink,#241f1b)] disabled:opacity-50"
                >
                  {agreementId ? t("subs.club.continueCheckout") : mode === "choose" && shownQueue.length === 0 ? t("subs.club.chooseYour12", { limit: QUEUE_LIMIT }) : t("subs.club.subscribeNow")}
                </button>
              ) : null}
              <p className="m-0 text-center text-label text-[var(--sand,#ece0c9)]">{t("subs.club.shipNote")}</p>
            </div>
          ) : null}
        </div>
      </section>

      {active && mode === "choose" && !agreementId ? (
        <section id={PICKER_ID} className="mx-auto max-w-[1240px] px-6 py-24 pb-36 lg:pb-24" aria-labelledby="pick-h">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-6">
            <div className="flex flex-col gap-3">
              <p className="text-[length:var(--fs-eyebrow)] font-semibold tracking-[var(--tracking-wide)] text-[var(--copper,#8c4435)] uppercase">{t("subs.club.queueEyebrow")}</p>
              <h2 id="pick-h" className="m-0 font-[family-name:var(--font-display)] text-[length:var(--fs-h2)] leading-[1.1] font-medium">{t("subs.club.queueTitle", { limit: QUEUE_LIMIT })}</h2>
              <p className="m-0 text-[length:var(--fs-body)] text-[var(--ink-2,#5b5148)]">{t("subs.club.queueLead")}</p>
            </div>
            <label className="flex min-h-[52px] min-w-[260px] flex-1 basis-[380px] items-center gap-2.5 rounded-full border border-[var(--line,#d9ccb4)] bg-white px-5">
              <span className="sr-only">{t("subs.club.search")}</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("subs.club.searchPlaceholder")}
                className="min-w-0 flex-1 border-0 bg-transparent text-[length:var(--fs-body)] text-[var(--ink,#241f1b)] outline-none"
              />
            </label>
          </div>

          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
            <div className="flex min-w-0 flex-col gap-5">
              {products.isSuccess ? (
                <PlanProductFilters
                  rows={products.data ?? []}
                  shown={visible.length}
                  value={{ ...pickerFilter, search }}
                  onChange={(next) => {
                    setSearch(next.search);
                    setPickerFilter({ family: next.family, sort: next.sort });
                  }}
                  showSearch={false}
                />
              ) : (
                <p className="m-0 text-[length:var(--fs-body)] text-[var(--ink-2,#5b5148)]">{t("subs.club.fragrancesForPlan")}</p>
              )}
              {products.isLoading ? <PageLoading shape="grid" label={t("subs.club.loadingFragrances")} /> : null}
              {products.isError ? (
                <SubscriptionErrorNotice
                  error={products.error}
                  fallback={t("subs.club.fragrancesFailed")}
                  onRetry={() => void products.refetch()}
                />
              ) : null}
              {products.isSuccess && visible.length === 0 ? (
                <div className="rounded-[20px] border border-dashed border-[var(--line,#d9ccb4)] px-6 py-12 text-center text-[length:var(--fs-body)] text-[var(--ink-2,#5b5148)]">
                  {search.trim() || pickerFilter.family ? t("subs.club.noMatch") : t("subs.club.noneForAudience")}
                </div>
              ) : null}
              <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-5">
                {visible.map((item) => {
                  const position = shownQueue.indexOf(item.variantId);
                  const queued = position >= 0;
                  const full = shownQueue.length >= QUEUE_LIMIT && !queued;
                  return (
                    <article key={item.variantId} className={`flex h-full min-w-0 flex-col overflow-hidden ${photoCorner} border border-[var(--line,#d9ccb4)] bg-white`}>
                      <div className={`${tileGround} relative h-48 shrink-0 overflow-hidden bg-[var(--cream-2,#f3ebda)]`}>
                        {item.imageUrl ? (
                          <SizedImage width={320} src={item.imageUrl} alt="" className="absolute inset-4 h-[calc(100%-2rem)] w-[calc(100%-2rem)] object-contain" />
                        ) : (
                          <Bottle tint={tintFor(item.name)} className="absolute inset-0 m-auto h-32 w-auto" />
                        )}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col gap-1 px-3.5 py-3">
                        {/* The scent above the name, as on every product card; the product code means nothing to a shopper. */}
                        {/* One height for every card: the spare line lies above the button, not between the words. */}
                        <div className="mb-2 flex min-h-[calc(1.375rem+2.7*var(--text-label))] flex-col gap-1">
                          <CardScent codes={item.families?.map((family) => family.code)} />
                          <h3 className="m-0 line-clamp-2 overflow-hidden text-label leading-[1.35] font-semibold break-words whitespace-normal" title={item.name}>{titleWords(item.name)}</h3>
                        </div>
                        <button
                          type="button"
                          aria-pressed={queued}
                          disabled={full}
                          onClick={() => toggleFragrance(item.variantId)}
                          className={`mt-auto flex min-h-[46px] cursor-pointer items-center justify-center rounded-full border border-[var(--ink,#241f1b)] text-[length:var(--fs-eyebrow)] font-semibold tracking-[0.06em] uppercase disabled:cursor-not-allowed ${queued ? "bg-[var(--ink,#241f1b)] text-[var(--cream,#faf6ee)]" : "bg-white text-[var(--ink,#241f1b)]"} disabled:opacity-50`}
                        >
                          {queued ? t("subs.club.monthN", { month: position + 1 }) : full ? t("subs.club.queueFull") : t("subs.club.addToQueue")}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            <aside className={`sticky ${STICKY_TOP} ${PANEL_MAX} hidden min-h-0 flex-col self-start lg:flex`}>
              <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden rounded-[20px] border border-[var(--line,#d9ccb4)] bg-white p-5">
                <div className="flex shrink-0 items-center gap-4">
                  <div className="relative size-[76px] shrink-0" role="img" aria-label={t("subs.club.chosenOf", { chosen: shownQueue.length, limit: QUEUE_LIMIT })}>
                    <svg className="size-full" viewBox="0 0 76 76" aria-hidden="true">
                      <circle cx="38" cy="38" r="30" fill="none" stroke="var(--cream-2, #f3ebda)" strokeWidth="5" />
                      <circle cx="38" cy="38" r="30" fill="none" stroke="var(--copper, #8c4435)" strokeWidth="5" strokeLinecap="round" strokeDasharray={dash} transform="rotate(-90 38 38)" />
                    </svg>
                    <span className="absolute inset-0 flex flex-col items-center justify-center leading-none text-[var(--ink,#241f1b)]">
                      <span className="text-title font-bold tabular-nums">{shownQueue.length}</span>
                      <span className="mt-0.5 text-caption font-semibold tracking-[0.08em] text-[var(--ink-2,#5b5148)] uppercase">{t("subs.club.ofLimit", { limit: QUEUE_LIMIT })}</span>
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[length:var(--fs-body-lg)] font-semibold">{t("subs.club.yourQueue")}</span>
                    <span className="text-label text-[var(--ink-2,#5b5148)]">
                      {remaining === 0 ? t("subs.club.allPlanned", { limit: QUEUE_LIMIT }) : t("subs.club.monthsLeft", { count: remaining })}
                    </span>
                  </div>
                </div>
                <span className="shrink-0 text-[length:var(--fs-eyebrow)] font-semibold tracking-[0.14em] uppercase">{t("subs.club.monthsInQueue")}</span>
                <ol className="m-0 flex min-h-0 flex-1 list-none flex-col gap-1 overflow-auto p-0">
                  {Array.from({ length: QUEUE_LIMIT }, (_, index) => {
                    const id = shownQueue[index];
                    const item = products.data?.find((row) => row.variantId === id);
                    return (
                      <li key={index} className="flex min-h-10 min-w-0 items-center gap-3 overflow-hidden border-b border-[var(--cream-2,#f3ebda)]">
                        <span className="w-9 shrink-0 text-[length:var(--fs-eyebrow)] font-semibold text-[var(--copper,#8c4435)]">{t("subs.club.monthShort", { month: index + 1 })}</span>
                        {item ? (
                          <>
                            <span className="size-2.5 shrink-0 rounded-full" style={{ background: tintFor(item.name) }} />
                            <span className="min-w-0 flex-1 truncate text-label font-semibold" title={item.name}>{titleWords(item.name)}</span>
                            <button type="button" aria-label={t("subs.club.remove", { name: item.name })} onClick={() => toggleFragrance(item.variantId)} className="grid h-10 w-8 shrink-0 cursor-pointer place-items-center text-[var(--ink-2,#5b5148)]">×</button>
                          </>
                        ) : (
                          <span className="min-w-0 flex-1 truncate text-label text-[var(--ink-2,#5b5148)] italic">{t("subs.club.perfumersChoice")}</span>
                        )}
                      </li>
                    );
                  })}
                </ol>
                <div className="shrink-0">
                  <button type="button" onClick={continueWithPlan} disabled={!canContinue || shownQueue.length === 0} className="flex min-h-11 w-full items-center justify-center whitespace-nowrap rounded-full bg-[var(--ink,#241f1b)] px-3 text-label font-semibold text-[var(--cream,#faf6ee)] disabled:cursor-not-allowed disabled:opacity-50">
                    {continueLabel}
                  </button>
                  <p className="m-0 mt-2 text-center text-caption text-[var(--ink-2,#5b5148)]">{t("subs.club.emptyMonthsNote")}</p>
                </div>
              </div>
            </aside>
          </div>

          {/* Phones and tablets: the months in the site's one bottom sheet (owner 2026-12-12): Escape,
              Back and the backdrop close it, focus stays in it, Continue in its footer. */}
          <BottomSheet
            open={monthsOpen && monthsIsSheet}
            onClose={() => setMonthsOpen(false)}
            title={t("subs.club.monthsInQueue")}
            footer={
              <button type="button" onClick={continueWithPlan} disabled={!canContinue || shownQueue.length === 0} className="flex min-h-11 w-full items-center justify-center whitespace-nowrap rounded-full bg-[var(--brand-ink)] px-4 text-body-sm font-semibold text-[var(--brand-surface)] disabled:opacity-50">
                {continueLabel}
              </button>
            }
          >
            <ol className="m-0 list-none p-0">
              {Array.from({ length: QUEUE_LIMIT }, (_, index) => {
                const id = shownQueue[index];
                const item = products.data?.find((row) => row.variantId === id);
                return (
                  <li key={index} className="flex min-h-10 items-center gap-3 border-b border-[var(--cream-2,#f3ebda)]">
                    <span className="w-9 shrink-0 text-[length:var(--fs-eyebrow)] font-semibold text-[var(--copper,#8c4435)]">{t("subs.club.monthShort", { month: index + 1 })}</span>
                    {item ? (
                      <>
                        <span className="min-w-0 flex-1 truncate text-label font-semibold">{titleWords(item.name)}</span>
                        <button type="button" aria-label={t("subs.club.remove", { name: item.name })} onClick={() => toggleFragrance(item.variantId)} className="grid h-10 w-8 place-items-center text-[var(--ink-2,#5b5148)]">×</button>
                      </>
                    ) : (
                      <span className="text-label text-[var(--ink-2,#5b5148)] italic">{t("subs.club.perfumersChoice")}</span>
                    )}
                  </li>
                );
              })}
            </ol>
          </BottomSheet>
          <div className="below-bar-fill fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line,#d9ccb4)] bg-[var(--cream,#faf6ee)] lg:hidden">
            <div className="flex items-center justify-between gap-3 px-4 pt-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative size-11 shrink-0" role="img" aria-label={t("subs.club.chosenShort", { chosen: shownQueue.length, limit: QUEUE_LIMIT })}>
                  <svg className="size-full" viewBox="0 0 76 76" aria-hidden="true">
                    <circle cx="38" cy="38" r="30" fill="none" stroke="var(--cream-2, #f3ebda)" strokeWidth="5" />
                    <circle cx="38" cy="38" r="30" fill="none" stroke="var(--copper, #8c4435)" strokeWidth="5" strokeLinecap="round" strokeDasharray={dash} transform="rotate(-90 38 38)" />
                  </svg>
                  <span className="absolute inset-0 grid place-items-center text-caption font-bold tabular-nums">{shownQueue.length}</span>
                </div>
                <p className="m-0 text-body font-semibold leading-tight">{t("subs.club.yourQueue")}</p>
              </div>
              <button type="button" className="shrink-0 text-label font-semibold text-[var(--copper,#8c4435)] underline" aria-expanded={monthsOpen} onClick={() => setMonthsOpen((open) => !open)}>
                {monthsOpen ? t("subs.club.hideMonths") : t("subs.club.viewMonths")}
              </button>
            </div>
            <div className="flex justify-center px-4 pt-2 pb-3">
              <button type="button" onClick={continueWithPlan} disabled={!canContinue || shownQueue.length === 0} className="flex min-h-11 w-full max-w-[18rem] items-center justify-center whitespace-nowrap rounded-full bg-[var(--ink,#241f1b)] px-4 text-body-sm font-semibold text-[var(--cream,#faf6ee)] disabled:opacity-50">
                {continueLabel}
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {active && mode === "surprise" ? (
        <section id="perfumers" className="mx-auto flex max-w-[900px] flex-col items-center gap-4 px-6 py-24 text-center">
          <h2 className="m-0 font-[family-name:var(--font-display)] text-[length:var(--fs-h2)] font-medium">{t("subs.club.leaveToPerfumers")}</h2>
          <p className="m-0 max-w-[560px] text-[length:var(--fs-body-lg)] leading-[var(--leading-body)] text-[var(--ink-2,#5b5148)]">
            {gender === "men" ? t("subs.club.perfumersPickMen") : t("subs.club.perfumersPickWomen")}
          </p>
          <button type="button" className="text-[length:var(--fs-body)] font-semibold text-[var(--copper,#8c4435)] underline" onClick={() => pickMode("choose")}>
            {t("subs.club.pickOwnInstead", { limit: QUEUE_LIMIT })}
          </button>
        </section>
      ) : null}
    </div>
  );
}
