"use client";

import { Select } from "@/components/ui/select/Select";
import { flagImageSrc } from "@/features/markets/utils/flagForMarket";
import { topbarFlag, topbarFlagImg, topbarMenu, topbarMenuTrigger } from "@/styles/siteChrome";
import { MediaImage } from "@/components/ui/MediaImage";

export type TopbarMenuOption = {
  id: string;
  label: string;
  flag?: string;
  lang?: string;
  countryCode?: string;
};

function TopbarFlag({
  flag,
  countryCode,
  inTopBar = false,
}: {
  flag?: string;
  countryCode?: string;
  /** The selected market's flag in the top bar: seen on load, so not lazy (UAE C92). */
  inTopBar?: boolean;
}) {
  if (countryCode) {
    return (
      <MediaImage
        className={topbarFlagImg}
        src={flagImageSrc(countryCode)}
        width={16}
        height={12}
        loading={inTopBar ? "eager" : "lazy"}
        alt=""
        aria-hidden="true"
      />
    );
  }
  if (!flag) return null;
  return (
    <span className={topbarFlag} aria-hidden="true">
      {flag}
    </span>
  );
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
        leading: <TopbarFlag flag={option.flag} countryCode={option.countryCode} />,
      }))}
      onChange={onChange}
      className={topbarMenu}
      triggerClassName={`${topbarMenuTrigger} aria-expanded:text-white!`}
      renderLabel={() => (
        <span className="inline-flex items-center gap-[0.28rem]" lang={selected.lang}>
          <TopbarFlag flag={selected.flag} countryCode={selected.countryCode} inTopBar />
          <span>{selected.label}</span>
        </span>
      )}
    />
  );
}
