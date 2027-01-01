"use client";

import { forwardRef, type CSSProperties, type FormEvent, type ReactNode } from "react";
import {
  Button,
  Field,
  FieldGrid,
  Fieldset,
  QuantityStepper,
  RadioCardGroup,
  SelectField,
  Steps,
  Wrap,
  type RadioCardOption,
  type Step,
} from "../../ui";
import { buttonClass } from "../../ui/Button";
import { ChevronIcon, cx, DefaultLink, type SapilLinkComponent } from "../../ui/shared";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { useShopLocale, useShopTranslator } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { ScrollMoreList } from "@/components/ui/ScrollMoreList";
import { intlLocale, type ShopLocale } from "@/lib/i18n/locales";
import { regionLabel as regionName } from "@/features/account/utils/addressDisplay";
import { SapilPhoneField } from "../commerce/SapilPhoneField";
import type { PaymentStepKind } from "@/features/checkout/utils/methodLabels";
import { isCurrencySign } from "@/lib/format/money";
import { BusySweep } from "@/components/ui/BusyContent";
import { SizedImage } from "@/components/ui/SizedImage";

const PAY_KIND_KEY = {
  card: "checkout.payKindCard",
  tabby: "checkout.payKindTabby",
  tamara: "checkout.payKindTamara",
  bank: "checkout.payKindBank",
  cash: "checkout.payKindCash",
} as const;

/** "Card, Tabby or cash" from what the market offers; a neutral hint until it is known. */
function paymentHint(
  kinds: readonly PaymentStepKind[],
  locale: ShopLocale,
  t: ReturnType<typeof useSapilCopy>,
): string {
  if (!kinds.length) return t("checkout.stepPaymentHint");
  const words = kinds.map((kind) => t(PAY_KIND_KEY[kind]));
  const tag = intlLocale(locale);
  const list = new Intl.ListFormat(tag, { type: "disjunction" }).format(words);
  return list.charAt(0).toLocaleUpperCase(tag) + list.slice(1);
}

/* ——— heading + progress (v9 `.co-head`) ——— */

export type CheckoutStepKey = "delivery" | "payment";

export function CheckoutHeader({
  step,
  bagHint,
  payKinds,
  onOpenBag,
  hidden,
}: {
  step: CheckoutStepKey;
  bagHint: string;
  /** The ways to pay this market offers (paymentStepKinds); empty until known. */
  payKinds?: readonly PaymentStepKind[];
  onOpenBag: () => void;
  hidden?: boolean;
}) {
  const t = useSapilCopy();
  // Lists ("Card, Tabby or cash") are joined in the page's own language.
  const locale = useShopLocale();
  const steps: Step[] = [
    { label: t("checkout.stepBag"), hint: bagHint, state: "done", onSelect: onOpenBag, selectLabel: t("checkout.stepBagOpen") },
    {
      label: t("checkout.stepDelivery"),
      hint: t("checkout.stepDeliveryHint"),
      state: step === "delivery" ? "current" : "done",
    },
    {
      label: t("checkout.stepPayment"),
      hint: paymentHint(payKinds ?? [], locale, t),
      state: step === "payment" ? "current" : "upcoming",
    },
    { label: t("checkout.stepConfirmation"), hint: t("checkout.stepConfirmationHint"), state: "upcoming" },
  ];
  return (
    <Wrap as="section" hidden={hidden} className="pt-[40px] max-900:pt-[24px]" data-co-head="">
      <div className="flex items-end justify-between gap-y-[16px] gap-x-[24px] flex-wrap mb-[20px] max-900:mb-[14px]">
        <h1 className="font-sapil-display font-[400] text-[clamp(24px,2.6vw,36px)] leading-[1] max-900:text-[24px]">
          {t("checkout.title")}
        </h1>
        <span className="flex items-center gap-[8px] text-[14px] font-[500] text-sapil-ink-2 max-900:text-[13px]">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true" className="w-[20px] h-[20px] text-sapil-ok">
            <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
            <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
          </svg>
          {t("checkout.secure")}
          <span className="max-900:hidden">{t("checkout.secureMore")}</span>
        </span>
      </div>
      <Steps steps={steps} label={t("checkout.progress")} />
    </Wrap>
  );
}

/* ——— mobile summary toggle (v9 `.co-sumtoggle`) ——— */

export function SummaryToggle({ open, onToggle, total }: { open: boolean; onToggle: () => void; total: ReactNode }) {
  const t = useSapilCopy();
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls="checkout-summary"
      onClick={onToggle}
      // Black so the order summary isn't missed on phones (owner 2026-12-31).
      className="hidden max-900:flex justify-between items-center h-[54px] px-[16px] bg-black text-white rounded-[8px] font-[500] text-[14px] order-[-2]"
    >
      <span className="flex items-center gap-[6px] [&_svg]:w-[18px] [&_svg]:h-[18px] [&_svg]:[transition:transform_.2s]">
        {open ? t("checkout.hideSummary") : t("checkout.showSummary")}
        <span className={cx("inline-grid", open && "[&_svg]:rotate-180")}>
          <ChevronIcon />
        </span>
      </span>
      <b className="text-white text-[15px] tabular-nums">{total}</b>
    </button>
  );
}

/* ——— contact + address fieldsets ——— */

export type AddressValue = {
  fullName: string;
  phone: string;
  address1: string;
  address2?: string;
  city: string;
  emirate: string;
};
export type AddressErrors = Partial<Record<"email" | "phone" | "fullName" | "emirate" | "city" | "address1" | "address2" | "company" | "postalCode", string>>;

export function ContactFieldset({
  email,
  onEmail,
  phone,
  onPhone,
  errors,
  before,
}: {
  email: string;
  onEmail: (value: string) => void;
  phone: string;
  onPhone: (value: string) => void;
  errors: AddressErrors;
  before?: ReactNode;
}) {
  const t = useSapilCopy();
  return (
    <Fieldset legend={t("checkout.contact")}>
      {before}
      <FieldGrid>
        <Field
          id="co-email"
          name="email"
          type="email"
          autoComplete="email"
          label={t("checkout.email")}
          placeholder={t("checkout.emailPlaceholder")}
          value={email}
          onChange={(event) => onEmail(event.target.value)}
          error={errors.email}
          required
        />
        <SapilPhoneField
          id="co-phone"
          name="phone"
          label={t("checkout.phone")}
          value={phone}
          onChange={onPhone}
          error={errors.phone}
        />
      </FieldGrid>
    </Fieldset>
  );
}

export function AddressFieldset({
  legend,
  idPrefix,
  value,
  onChange,
  regionLabel,
  regionPlaceholder,
  regions,
  countryCode,
  errors,
}: {
  legend: ReactNode;
  idPrefix: string;
  value: AddressValue;
  onChange: (field: keyof AddressValue, next: string) => void;
  regionLabel: string;
  regionPlaceholder: string;
  regions: readonly string[];
  /** Shows each region in the page's language (the saved value stays English). */
  countryCode?: string;
  errors: AddressErrors;
}) {
  const t = useSapilCopy();
  const shopT = useShopTranslator();
  return (
    <Fieldset legend={legend}>
      <FieldGrid>
        <Field
          id={`${idPrefix}-name`}
          wide
          autoComplete="name"
          label={t("checkout.fullName")}
          placeholder={t("checkout.fullNamePlaceholder")}
          value={value.fullName}
          onChange={(event) => onChange("fullName", event.target.value)}
          error={errors.fullName}
          required
        />
        <SelectField
          id={`${idPrefix}-region`}
          label={regionLabel}
          autoComplete="address-level1"
          value={value.emirate}
          onChange={(next) => onChange("emirate", next)}
          error={errors.emirate}
          required
          placeholder={regionPlaceholder}
          options={regions.map((region) => ({
            value: region,
            label: countryCode ? regionName(countryCode, region, shopT) : region,
          }))}
        />
        <Field
          id={`${idPrefix}-area`}
          autoComplete="address-level2"
          label={t("checkout.area")}
          placeholder={t("checkout.areaPlaceholder")}
          value={value.city}
          onChange={(event) => onChange("city", event.target.value)}
          error={errors.city}
          required
        />
        <Field
          id={`${idPrefix}-street`}
          wide
          autoComplete="address-line1"
          label={t("checkout.street")}
          placeholder={t("checkout.streetPlaceholder")}
          value={value.address1}
          onChange={(event) => onChange("address1", event.target.value)}
          error={errors.address1}
          required
        />
        <Field
          id={`${idPrefix}-apt`}
          autoComplete="address-line2"
          label={t("checkout.apartment")}
          optional={t("checkout.optional")}
          placeholder={t("checkout.apartmentPlaceholder")}
          value={value.address2 ?? ""}
          onChange={(event) => onChange("address2", event.target.value)}
        />
      </FieldGrid>
    </Fieldset>
  );
}

export function DeliveryMethodFieldset({
  options,
  value,
  onChange,
  message,
}: {
  options: RadioCardOption[];
  value: string | null;
  onChange: (value: string) => void;
  /** loading / none */
  message?: ReactNode;
}) {
  const t = useSapilCopy();
  return (
    <Fieldset legend={t("checkout.method")}>
      {options.length ? (
        <RadioCardGroup name="deliveryMethod" options={options} value={value ?? undefined} onValueChange={onChange} />
      ) : (
        <p className="clear-both text-[14px] text-sapil-ink-2" role="status">
          {message}
        </p>
      )}
    </Fieldset>
  );
}

/* ——— buttons ——— */

export const NextButton = forwardRef<
  HTMLButtonElement,
  { children: ReactNode; type?: "submit" | "button"; disabled?: boolean; onClick?: () => void; arrow?: boolean }
>(function NextButton({ children, type = "submit", disabled, onClick, arrow = true }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cx(buttonClass("dark"), "!h-[56px] !rounded-full !text-[15px] [&_svg]:w-[20px] [&_svg]:h-[20px]")}
    >
      {children}
      {arrow ? (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="rtl:-scale-x-100">
          <path d="M5 12h14m-5-5 5 5-5 5" />
        </svg>
      ) : null}
    </button>
  );
});

/* ——— review (v9 `.review`) ——— */

export function ReviewBlock({ rows }: { rows: Array<{ label: string; value: ReactNode; onChange: () => void }> }) {
  const t = useSapilCopy();
  return (
    <dl className="bg-sapil-white rounded-[8px] py-[6px] px-[16px] max-[767px]:px-[8px]">
      {rows.map((row) => (
        <div
          key={row.label}
          className="grid grid-cols-[110px_minmax(0,1fr)_auto] gap-[16px] items-baseline py-[16px] border-b border-sapil-line last:border-b-0 text-[14px] max-900:grid-cols-[minmax(0,1fr)_auto] max-900:gap-y-[4px] max-900:gap-x-[12px]"
        >
          <dt className="text-sapil-muted text-[14px] max-900:col-span-full">{row.label}</dt>
          <dd className="min-w-0 break-words">{row.value}</dd>
          <button type="button" onClick={row.onChange} className={cx(buttonClass("link"), "!text-[14px]")}>
            {t("checkout.change")}
          </button>
        </div>
      ))}
    </dl>
  );
}

/* ——— order summary (v9 `.co-sum`) ——— */

export type SummaryLine = {
  key: string;
  name: string;
  href: string;
  imageSrc?: string;
  tile?: string;
  quantity: number;
  max?: number;
  meta?: ReactNode;
  /** which offers changed the line's price (QA-85) */
  offers?: ReactNode;
  price: ReactNode;
  was?: ReactNode;
};

export type SummaryTotalRow = {
  key: string;
  label: ReactNode;
  sub?: ReactNode;
  value: ReactNode;
  /** The figure before discounts, struck before `value` (the bag's subtotal, as in the drawer). */
  was?: ReactNode;
  tone?: "save";
};

export type PromoFormProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  disabled?: boolean;
  busy?: boolean;
  submitLabel: string;
  /** the codes already on the bag, above the field */
  codes?: ReactNode;
  /** shown under the field: an error, a code that needs sign-in or one that took another's place */
  message?: { tone: "bad" | "info"; content: ReactNode } | null;
  /** one line until opened (the bag page's summary, Azure QA-98) */
  foldable?: boolean;
};

export function OrderSummary({
  title,
  sticky = true,
  phoneFirst = true,
  open,
  lines,
  extra,
  offers,
  promo,
  rewards,
  rows,
  grand,
  vatNote,
  notes,
  trust,
  onQuantity,
  LinkComponent = DefaultLink,
}: {
  /** heading; "Order summary" when left out */
  title?: ReactNode;
  /** stays in view while the page scrolls (desktop) */
  sticky?: boolean;
  /**
   * Phones: above the page's other column (checkout: the summary opens at the top). The bag page
   * lists its lines first (Azure QA-98: title → summary → lines read the wrong way round).
   */
  phoneFirst?: boolean;
  open: boolean;
  lines: SummaryLine[];
  /** free gifts etc., after the lines */
  extra?: ReactNode;
  /** the applied offers, right above the totals they explain (Azure QA-100, as SA's compact rows) */
  offers?: ReactNode;
  promo?: PromoFormProps;
  /** reward points box, under the discount code */
  rewards?: ReactNode;
  rows: SummaryTotalRow[];
  /** busy: the figure is being worked out: it keeps the last one with a sweep (QA-72). */
  /** `busyLabel`: said once (a status) while the total is being brought up to date. */
  grand: { label: ReactNode; currency: string; amount: string; busy?: boolean; busyLabel?: string };
  vatNote?: ReactNode;
  notes?: ReactNode;
  trust: string[];
  onQuantity?: (key: string, quantity: number) => void;
  LinkComponent?: SapilLinkComponent;
}) {
  const t = useSapilCopy();
  const shop = useShopCopy();
  return (
    <aside
      id="checkout-summary"
      aria-label={t("checkout.summary")}
      className={cx(
        // Desktop: the column stays in view and fits the screen; only the item list scrolls, so the
        // total is always visible (Azure QA-100, as Swiss Arabian's QA-73). Phones: the page scrolls.
        // As Swiss Arabian's summary (owner 2026-12-31): 24px under the header, white, 8px corners, 16px inside.
        sticky && "sticky top-[calc(var(--sapil-sticky-h,0px)+24px)] flex flex-col max-h-[calc(100dvh-var(--sapil-sticky-h,0px)-48px)] overflow-y-auto max-900:block max-900:max-h-none max-900:overflow-visible",
        "bg-sapil-white rounded-[8px] p-[16px] shadow-[0_8px_28px_rgba(0,0,0,0.04)]",
        "max-900:static max-[767px]:p-[8px]",
        phoneFirst && "max-900:order-[-1]",
        open ? "max-900:block" : "max-900:hidden",
      )}
    >
      <h2 className="font-sapil-sans font-[500] text-[16px] leading-[normal] mb-[12px] max-900:hidden">{title ?? t("checkout.summary")}</h2>
      {lines.length ? (
        // Only the items scroll (fade + "more" button while some are below), never shorter than
        // two lines; phones show the whole list (the page scrolls).
        <ScrollMoreList
          label={shop("checkout.summary.itemsRegion")}
          moreLabel={shop("checkout.summary.moreItems")}
          minHeight={144}
          frameClassName="flex-[0_1_auto] mx-[-8px] max-900:!min-h-0"
          className="px-[8px] max-900:overflow-visible"
        >
        <ul className="list-none m-0 p-0">
          {lines.map((line) => (
            <li
              key={line.key}
              style={line.tile ? ({ "--sapil-tile": `var(--sapil-p-${line.tile})` } as CSSProperties) : undefined}
              className="grid grid-cols-[68px_minmax(0,1fr)_auto] gap-[14px] items-center py-[12px] border-b border-sapil-line"
            >
              {/* The count badge in the logo blue, as every Sapil count (owner 2026-12-14; was ink). */}
              <span className="relative aspect-square rounded-[14px] bg-sapil-tile grid place-items-center">
                {line.imageSrc ? (
                  <SizedImage width={80} src={line.imageSrc} alt="" className="h-[86%] object-contain" />
                ) : null}
                <b className="absolute top-[-7px] end-[-7px] min-w-[22px] h-[22px] rounded-[11px] bg-sapil-accent text-sapil-white text-[12px] grid place-items-center px-[6px]">
                  <span className="sr-only">{t("checkout.lineQty", { count: line.quantity })}</span>
                  <span aria-hidden="true">{line.quantity}</span>
                </b>
              </span>
              <span className="min-w-0">
                <LinkComponent href={line.href} className="block font-[500] text-[14px] leading-[1.3]">
                  {line.name}
                </LinkComponent>
                {line.meta ? <small className="block text-[13px] text-sapil-muted">{line.meta}</small> : null}
              {line.offers ? <span className="block mt-[4px]">{line.offers}</span> : null}
                {onQuantity ? (
                  <QuantityStepper
                    variant="compact"
                    value={line.quantity}
                    max={line.max}
                    min={1}
                    onChange={(next) => onQuantity(line.key, next)}
                    labels={{
                      group: t("bag.quantity", { name: line.name }),
                      decrease: t("checkout.oneLess", { name: line.name }),
                      increase: t("checkout.oneMore", { name: line.name }),
                    }}
                  />
                ) : null}
              </span>
              <span className="text-[14px] tabular-nums font-[500] text-end">
                {line.price}
                {line.was ? (
                  <s className="block text-[13px] font-[400] text-sapil-muted">
                    <span className="sr-only">{t("bag.was")} </span>
                    {line.was}
                  </s>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
        </ScrollMoreList>
      ) : null}
      {extra}
      {promo ? <PromoForm {...promo} /> : null}
      {rewards}
      {offers ? <div className="mt-[14px]">{offers}</div> : null}
      <p className="sr-only" role="status">
        {grand.busyLabel ?? ""}
      </p>
      <dl className="mt-[14px] border-t border-sapil-line pt-[12px]" aria-busy={grand.busy || undefined}>
        {rows.map((row) => (
          <div
            key={row.key}
            className={cx(
              "flex justify-between gap-[16px] py-[5px] text-[14px]",
              row.tone === "save" ? "text-sapil-ok" : "text-sapil-ink-2",
            )}
          >
            <dt className="min-w-0 [overflow-wrap:anywhere]">
              {row.label}
              {row.sub ? <small className="block text-[12px] text-sapil-muted">{row.sub}</small> : null}
            </dt>
            <dd className={cx("font-[500] tabular-nums whitespace-nowrap", row.tone === "save" ? "text-sapil-ok" : "text-sapil-ink")}>
              {row.was ? (
                <s className="me-[6px] text-[13px] font-[400] text-sapil-muted">
                  <span className="sr-only">{t("bag.was")} </span>
                  {row.was}
                </s>
              ) : null}
              {row.value}
            </dd>
          </div>
        ))}
        {/* The label on the figure's baseline; the big figure's line box no taller than it (owner
            2026-12-14: no empty band between Total and Checkout). */}
        <div className="flex items-baseline justify-between gap-[16px] border-t border-sapil-line mt-[8px] pt-[14px] pb-[4px] text-[16px] text-sapil-ink font-[500]">
          <dt>{grand.label}</dt>
          <dd className="relative overflow-hidden text-[22px] leading-[1.15] font-[500] tabular-nums whitespace-nowrap">
            {grand.busy ? <BusySweep /> : null}
            {grand.busy && !grand.amount ? (
              <span className="inline-block h-[0.8em] w-[4.5em] rounded-[4px] bg-sapil-sand align-middle" aria-hidden="true" />
            ) : null}
            {isCurrencySign(grand.currency) ? (
              // The currency's sign at the digits' size, on their left in every language (UAE-G900).
              <bdi dir="ltr">
                {grand.currency}
                {grand.amount}
              </bdi>
            ) : (
              // Code and amount as one left-to-right run (never reordered on Arabic pages).
              <bdi dir="ltr">
                <small className="text-[13px] font-[500] text-sapil-muted me-[2px]">{grand.currency}</small> {grand.amount}
              </bdi>
            )}
          </dd>
        </div>
      </dl>
      {vatNote ? <p className="text-[13px] text-sapil-muted text-end">{vatNote}</p> : null}
      {notes}
      {trust.length ? (
        <ul className="list-none flex flex-wrap gap-[8px] mt-[18px]">
          {trust.map((item) => (
            <li key={item} className="text-[12px] font-[500] bg-sapil-sand rounded-full py-[6px] px-[12px] text-sapil-ink-2">
              {item}
            </li>
          ))}
        </ul>
      ) : null}
    </aside>
  );
}

function PromoForm({ value, onChange, onSubmit, disabled, busy, submitLabel, message, codes, foldable = false }: PromoFormProps) {
  const t = useSapilCopy();
  const form = (
    <>
      {codes}
      <form className="flex gap-[8px] mt-[18px]" onSubmit={onSubmit} noValidate>
        <label className="sr-only" htmlFor="co-promo">
          {t("checkout.promoLabel")}
        </label>
        <input
          id="co-promo"
          name="coupon"
          autoComplete="off"
          spellCheck={false}
          autoCapitalize="characters"
          autoCorrect="off"
          enterKeyHint="done"
          placeholder={t("checkout.promoPlaceholder")}
          aria-describedby="co-promo-msg"
          aria-invalid={message?.tone === "bad" ? true : undefined}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className="h-[46px] rounded-[10px] border border-sapil-line-2 bg-sapil-card px-[16px] font-sapil-sans text-[14px] text-sapil-ink w-full min-w-0 placeholder:text-[#757575] [transition:border-color_.18s,box-shadow_.18s] focus:outline-none focus:border-sapil-accent focus:shadow-[0_0_0_3px_var(--sapil-accent-soft)]"
        />
        <Button type="submit" variant="line" disabled={disabled || busy || !value.trim()} className="!h-[46px] !px-[18px] shrink-0">
          {submitLabel}
        </Button>
      </form>
      <p
        id="co-promo-msg"
        aria-live="polite"
        className={cx(
          "text-[13px] mt-[8px] mb-[6px] empty:hidden",
          message?.tone === "bad" ? "text-sapil-sale" : "text-sapil-ink-2",
        )}
      >
        {message?.content}
      </p>
    </>
  );
  if (!foldable) return form;
  // One line ("Promo code +") until opened, so the totals and Checkout stay in view on a laptop
  // screen (Azure QA-98, the pattern of Swiss Arabian's CouponFold). Open while a code is applied or
  // something is said about it, so nothing is ever hidden.
  return (
    <details className="group/fold mt-[18px] border-t border-sapil-line pt-[4px]" open={Boolean(message) || undefined}>
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between text-[14px] font-[500] text-sapil-ink [&::-webkit-details-marker]:hidden">
        {t("checkout.promoLabel")}
        <span aria-hidden="true" className="text-[18px] leading-none [transition:transform_.2s] group-open/fold:rotate-45 motion-reduce:transition-none">
          +
        </span>
      </summary>
      <div className="[&>form]:mt-[4px]">{form}</div>
    </details>
  );
}

/* ——— empty / blocked bag (v9 `.co-empty`) ——— */

export function CheckoutEmptyCard({
  title,
  body,
  actions,
}: {
  title: ReactNode;
  body: ReactNode;
  actions: ReactNode;
}) {
  return (
    <div className="bg-sapil-white rounded-[8px] py-[56px] px-[40px] text-center max-900:py-[40px] max-900:px-[20px]">
      <h1 className={body ? "text-[24px] mb-[10px]" : "text-[24px] mb-[24px]"}>{title}</h1>
      {body ? <p className="text-sapil-ink-2 mb-[24px]">{body}</p> : null}
      <div className="flex gap-[10px] justify-center flex-wrap">{actions}</div>
    </div>
  );
}
