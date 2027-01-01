import { Globe } from "lucide-react";
import { MediaImage } from "@/components/ui/MediaImage";
import { flagImageSrc } from "../utils/flagForMarket";

export type FlaggedMarket = {
  /** The flag as an emoji, for a place without room for a picture. */
  flag?: string;
  countryCode?: string | null;
  /** Serves many countries (Global): its own country is nominal, so its flag would mislead (889). */
  manyCountries?: boolean;
};

/**
 * The picture beside a market's name, in both brands: its country's flag, or a globe for a market of many
 * countries. Always beside the name as text, so a screen reader reads the name and skips the picture.
 * `eager`: seen on load (the selected market in the top bar), so not lazy (UAE C92).
 */
export function MarketFlag({
  market,
  width,
  height,
  className,
  emojiClassName,
  eager = false,
}: {
  market: FlaggedMarket;
  width: number;
  height: number;
  className?: string;
  emojiClassName?: string;
  eager?: boolean;
}) {
  if (market.manyCountries) {
    return (
      <span
        aria-hidden="true"
        data-market-globe=""
        className="inline-flex flex-none items-center justify-center align-[-2px]"
        style={{ width, height }}
      >
        <Globe size={height + 2} strokeWidth={1.75} className="flex-none" />
      </span>
    );
  }
  if (market.countryCode) {
    return (
      <MediaImage
        src={flagImageSrc(market.countryCode)}
        width={width}
        height={height}
        loading={eager ? "eager" : "lazy"}
        alt=""
        aria-hidden="true"
        className={className}
      />
    );
  }
  return market.flag ? (
    <span aria-hidden="true" className={emojiClassName}>
      {market.flag}
    </span>
  ) : null;
}
