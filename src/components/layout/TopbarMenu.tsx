"use client";

import { Select } from "@/components/ui/select/Select";
import { MarketFlag, type FlaggedMarket } from "@/features/markets/components/MarketFlag";
import { topbarFlag, topbarFlagImg, topbarMenu, topbarMenuTrigger } from "@/styles/siteChrome";

export type TopbarMenuOption = FlaggedMarket & {
  id: string;
  label: string;
  lang?: string;
};

function TopbarFlag({ market, eager }: { market: TopbarMenuOption; eager?: boolean }) {
  return <MarketFlag market={market} width={16} height={12} className={topbarFlagImg} emojiClassName={topbarFlag} eager={eager} />;
}

/**
 * The header's ship-to and language switches on the site's shared dropdown (U113): keyboard and
 * screen readers as every dropdown, the phone sheet on small screens, the header's own small caps.
 */
export function TopbarMenu({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly TopbarMenuOption[];
  onChange: (id: string) => void;
}) {
  const selected = options.find((option) => option.id === value) ?? options[0];
  if (!selected) return null;
  return (
    <Select
      label={label}
      labelHidden
      value={selected.id}
      options={options.map((option) => ({
        value: option.id,
        label: option.label,
        lang: option.lang,
        leading: <TopbarFlag market={option} />,
      }))}
      onChange={onChange}
      className={topbarMenu}
      triggerClassName={`${topbarMenuTrigger} aria-expanded:text-white!`}
      renderLabel={() => (
        <span className="inline-flex items-center gap-[0.28rem]" lang={selected.lang}>
          <TopbarFlag market={selected} eager />
          <span>{selected.label}</span>
        </span>
      )}
    />
  );
}
