"use client";

import { Select } from "@/components/ui/select/Select";
import { useLanguageSwitch } from "@/hooks/useLanguageSwitch";
import { useMarket } from "@/providers/MarketProvider";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { cx } from "../../ui";

/* No v9 design: a pair of chip-styled dropdowns (v9 `.chip` look) on the site's shared Select. */
const CHIP =
  "inline-flex h-[40px] cursor-pointer items-center gap-2 rounded-full border border-sapil-line-2 bg-sapil-card ps-[16px] pe-[14px] text-[14px] font-[500] text-sapil-ink [transition:border-color_.18s] hover:border-sapil-ink focus-visible:outline-none aria-expanded:border-sapil-ink";

/** Country (market) and language pickers, from the market provider. Hidden when there is nothing to choose. */
export function SapilLocaleSwitcher({ className }: { className?: string }) {
  const t = useSapilCopy();
  const { marketId, setMarketId, regionOptions, languageOptions } = useMarket();
  const { languageId, setLanguageId } = useLanguageSwitch();
  const showMarket = regionOptions.length > 1;
  const showLanguage = languageOptions.length > 1;
  if (!showMarket && !showLanguage) return null;
  return (
    <div className={cx("flex flex-wrap items-center gap-[8px]", className)}>
      {showMarket ? (
        <Select
          label={t("shell.country")}
          labelHidden
          value={marketId ?? regionOptions[0]?.id ?? ""}
          options={regionOptions.map((r) => ({ value: r.id, label: r.flag ? `${r.flag} ${r.label}` : r.label }))}
          onChange={setMarketId}
          triggerClassName={CHIP}
        />
      ) : null}
      {showLanguage ? (
        <Select
          label={t("shell.language")}
          labelHidden
          value={languageId}
          options={languageOptions.map((l) => ({ value: l.id, label: l.label }))}
          onChange={setLanguageId}
          triggerClassName={CHIP}
        />
      ) : null}
    </div>
  );
}
