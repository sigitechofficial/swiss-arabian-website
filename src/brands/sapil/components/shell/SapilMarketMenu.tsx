"use client";

import { Select } from "@/components/ui/select/Select";
import { MediaImage } from "@/components/ui/MediaImage";
import { flagImageSrc } from "@/features/markets/utils/flagForMarket";
import { useLanguageSwitch } from "@/hooks/useLanguageSwitch";
import { useMarket } from "@/providers/MarketProvider";
import { useSapilCopy } from "../../i18n/SapilCopy";

type Flagged = { flag?: string; countryCode?: string };

/** `inTopBar`: the selected market's flag, seen on load, so not lazy (UAE C92). */
function Flag({ flag, countryCode, inTopBar = false }: Flagged & { inTopBar?: boolean }) {
  if (countryCode) {
    return (
      <MediaImage
        src={flagImageSrc(countryCode)}
        width={20}
        height={14}
        loading={inTopBar ? "eager" : "lazy"}
        alt=""
        aria-hidden="true"
        className="w-[20px] h-[14px] rounded-[3px] object-cover shadow-[0_0_0_1px_rgba(30,27,24,.08)] flex-none"
      />
    );
  }
  return flag ? (
    <span aria-hidden="true" className="text-[15px] leading-none">
      {flag}
    </span>
  ) : null;
}

export type PickerOption = Flagged & { id: string; label: string; lang?: string };

const TRIGGER_BASE =
  "inline-flex items-center rounded-full border text-sapil-ink whitespace-nowrap [transition:border-color_.18s,background_.18s] hover:border-sapil-ink aria-expanded:border-sapil-ink [&_svg]:[transition:transform_.2s_var(--sapil-ease)] aria-expanded:[&_svg]:[transform:rotate(180deg)]";
const TRIGGER = `${TRIGGER_BASE} gap-[8px] h-[40px] ps-[12px] pe-[10px] border-sapil-line-2 bg-sapil-card text-[14px] font-[500] [&_svg]:w-[16px] [&_svg]:h-[16px]`;
/** For the black top bar: shorter, smaller type, white on a faint white wash; open, the chip turns white. */
const TRIGGER_COMPACT = `${TRIGGER_BASE} gap-[6px] h-[30px] ps-[10px] pe-[8px] border-sapil-white/25 bg-sapil-white/10 !text-sapil-white hover:!border-sapil-white hover:bg-sapil-white/20 aria-expanded:bg-sapil-white aria-expanded:!text-sapil-ink text-[13px] font-[500] [&_svg]:w-[14px] [&_svg]:h-[14px]`;

/**
 * One header dropdown in Sapil's chip look (Swiss Arabian's top-bar "Ship to" and language menus), on
 * the site's shared dropdown (U113): keyboard and screen readers as every dropdown, the phone sheet
 * on small screens. The chip shows the current choice.
 */
export function SapilHeaderPicker({
  label,
  value,
  options,
  onChange,
  withFlags = false,
  compact = false,
}: {
  /** What is being picked ("Ship to", "Language"): the list's name and the chip's prefix. */
  label: string;
  value: string | null;
  options: readonly PickerOption[];
  onChange: (id: string) => void;
  withFlags?: boolean;
  /** The top bar's smaller chip. */
  compact?: boolean;
}) {
  const selected = options.find((o) => o.id === value) ?? options[0];
  if (!selected) return null;
  return (
    <Select
      label={label}
      labelHidden
      value={selected.id}
      options={options.map((o) => ({
        value: o.id,
        label: o.label,
        lang: o.lang,
        leading: withFlags ? <Flag flag={o.flag} countryCode={o.countryCode} /> : undefined,
      }))}
      onChange={onChange}
      triggerClassName={`${compact ? TRIGGER_COMPACT : TRIGGER} cursor-pointer`}
      renderLabel={() => (
        <span className="inline-flex items-center gap-[8px]" lang={selected.lang}>
          {withFlags ? <Flag flag={selected.flag} countryCode={selected.countryCode} inTopBar /> : null}
          <span>{selected.label}</span>
        </span>
      )}
    />
  );
}

/**
 * The two dropdowns, as in Swiss Arabian's top bar: the market ("Ship to", with
 * flags; choosing one switches it in place; shown with a single market too) and
 * the language (the page reloads in it). Each shows whenever the market provider
 * has an option for it. `compact`: the chips for the black top bar.
 */
export function SapilMarketMenu({ compact = false }: { compact?: boolean }) {
  const t = useSapilCopy();
  const { marketId, setMarketId, regionOptions, languageOptions } = useMarket();
  const { languageId, setLanguageId } = useLanguageSwitch();
  if (!regionOptions.length && !languageOptions.length) return null;
  return (
    <div className={compact ? "flex items-center gap-[6px]" : "flex items-center gap-[8px] me-[6px]"} data-sapil-market-menu="">
      <SapilHeaderPicker label={t("shell.shipTo")} value={marketId} options={regionOptions} onChange={setMarketId} withFlags compact={compact} />
      <SapilHeaderPicker label={t("shell.language")} value={languageId} options={languageOptions} onChange={setLanguageId} compact={compact} />
    </div>
  );
}
