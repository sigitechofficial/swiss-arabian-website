import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { TextWithLinks } from "@/lib/i18n/TextWithLinks";

/**
 * An exchange's replacement is an order with a number of its own: this names the order it belongs to.
 * `linked` opens that order in the account; a guest only sees its number.
 */
export function ReplacementForLine({
  replacementFor,
  text,
  linked = false,
  className,
}: {
  replacementFor: { orderId: string; orderNumber: string } | null | undefined;
  /** The brand's sentence with its slot (`linkSlots(["order"])`). */
  text: string;
  linked?: boolean;
  className?: string;
}) {
  if (!replacementFor) return null;
  const number = <bdi dir="ltr">{replacementFor.orderNumber}</bdi>;
  return (
    <p className={className} data-testid="replacement-for">
      <TextWithLinks
        text={text}
        links={{
          order: linked ? (
            <LocaleLink href={`/account/orders/${encodeURIComponent(replacementFor.orderId)}`} className="underline">
              {number}
            </LocaleLink>
          ) : (
            number
          ),
        }}
      />
    </p>
  );
}
