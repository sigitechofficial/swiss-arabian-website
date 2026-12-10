import type { Translator } from "@/lib/i18n/messages";
import type { SupportContact } from "../api/supportContact.service";

/**
 * The market's customer-care channels as links (UAE-G832): WhatsApp, call, email, then the hours.
 * Numbers and addresses are shown exactly as entered, left to right. Renders nothing without a
 * channel. Server and client components both use it (the caller passes its copy function).
 */
export function SupportContactLinks({
  contact,
  t,
  className = "",
}: {
  contact: SupportContact | null;
  t: Translator;
  className?: string;
}) {
  if (!contact) return null;
  const item =
    "inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--line,#d9ccb4)] bg-white px-4 text-[0.9rem] font-medium text-[var(--ink,#241f1b)] no-underline hover:border-[var(--ink,#241f1b)]";
  return (
    <div className={`grid gap-2 ${className}`} data-support-contact>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {contact.whatsappUrl ? (
          <li>
            <a className={item} href={contact.whatsappUrl} target="_blank" rel="noopener noreferrer">
              {t("support.whatsapp")}
              {contact.whatsapp && !/^https?:/i.test(contact.whatsapp) ? (
                <bdi dir="ltr" className="font-normal text-[var(--ink-2,#5b5148)]">
                  {contact.whatsapp}
                </bdi>
              ) : null}
            </a>
          </li>
        ) : null}
        {contact.phoneUrl ? (
          <li>
            <a className={item} href={contact.phoneUrl}>
              {t("support.call")}
              {contact.phone ? (
                <bdi dir="ltr" className="font-normal text-[var(--ink-2,#5b5148)]">
                  {contact.phone}
                </bdi>
              ) : null}
            </a>
          </li>
        ) : null}
        {contact.emailUrl ? (
          <li>
            <a className={item} href={contact.emailUrl}>
              {t("support.email")}
              {contact.email ? (
                <bdi dir="ltr" className="font-normal text-[var(--ink-2,#5b5148)]">
                  {contact.email}
                </bdi>
              ) : null}
            </a>
          </li>
        ) : null}
      </ul>
      {contact.hours ? (
        <p className="m-0 text-[0.85rem] text-[var(--ink-2,#5b5148)]">{t("support.hours", { hours: contact.hours })}</p>
      ) : null}
    </div>
  );
}
