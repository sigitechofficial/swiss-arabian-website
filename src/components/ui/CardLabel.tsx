import { maskedCardDigits } from "@/lib/format/cardScheme";

/**
 * A saved card as shoppers read it: its name, then "•••• 4242" (UAE-G1303). Two parts, each
 * direction-isolated: the name in its own direction, the masked number always left to right, with
 * a real gap between them, so an Arabic page reads "Visa  •••• 4242" in the right order and never
 * "4242Visa ••••". Every brand's card rows use it.
 */
export function CardLabel({
  name,
  last4,
  className,
}: {
  name: string;
  last4: string | null | undefined;
  className?: string;
}) {
  const digits = maskedCardDigits(last4);
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-2 ${className ?? ""}`} data-card-label="">
      <bdi>{name}</bdi>
      {digits ? (
        <bdi dir="ltr" className="whitespace-nowrap tabular-nums">
          {digits}
        </bdi>
      ) : null}
    </span>
  );
}
