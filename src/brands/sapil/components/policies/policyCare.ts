import { fetchSupportContact } from "@/features/support/api/supportContact.service";
import type { SapilTranslator } from "../../i18n/SapilCopy";

/** Who a policy page tells the shopper to call or write to. */
export type PolicyCare = { phone: string; phoneUrl: string; emailUrl: string; hours: string };

/** The design's own contact (2026-12-24), shown only for a line the store has not filled in yet. */
const DESIGN_CONTACT = {
  phone: "+971 54 583 4326",
  phoneUrl: "tel:+971545834326",
  emailUrl: "mailto:customerservice@sapguae.com",
} as const;

/** The market's customer care from the admin (Settings → Store details), line by line. */
export async function policyCare(zoneCode: string | null | undefined, locale: string, t: SapilTranslator): Promise<PolicyCare> {
  const contact = zoneCode ? await fetchSupportContact(zoneCode, locale).catch(() => null) : null;
  const own = contact?.phone && contact.phoneUrl ? { phone: contact.phone, phoneUrl: contact.phoneUrl } : DESIGN_CONTACT;
  return {
    phone: own.phone,
    phoneUrl: own.phoneUrl,
    emailUrl: contact?.emailUrl ?? DESIGN_CONTACT.emailUrl,
    hours: contact?.hours ?? t("policies.helpHours"),
  };
}
