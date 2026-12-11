import { TextWithLinks } from "@/lib/i18n/TextWithLinks";
import type { voucherSubline } from "../utils/offerVoucher";

/**
 * The product page voucher's "Other offers" line (`voucherSubline`): the page's sentence with each
 * offer name isolated (`<bdi>`), so names in another script keep the sentence in order (QA-79,
 * QA-97). It wraps instead of cutting a name off (QA-92).
 */
export function OtherOffersLine({
  subline,
  id,
  className,
}: {
  subline: NonNullable<ReturnType<typeof voucherSubline>>;
  id?: string;
  className?: string;
}) {
  return (
    <span id={id} className={`[overflow-wrap:anywhere] ${className ?? ""}`}>
      <TextWithLinks
        text={subline.text}
        links={{
          first: <bdi>{subline.names.first}</bdi>,
          second: <bdi>{subline.names.second}</bdi>,
        }}
      />
    </span>
  );
}
