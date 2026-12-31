import { D2ContactPage } from "@/features/site-pages/design2/D2ContactPage";
import { loadD2Page } from "@/features/site-pages/design2/loadD2Page";
import type { SupportContact } from "../api/supportContact.service";
import type { Translator } from "@/lib/i18n/messages";
import type { ShopLocale } from "@/lib/i18n/locales";
import type { WebsiteForm } from "@/features/website-forms/types";
import { ContactPageView } from "./ContactPageView";

export type ContactRouteProps = {
  t: Translator;
  locale: ShopLocale;
  zoneCode: string | null;
  contact: SupportContact | null;
  /** The market's contact page text (Pages & policies), or nothing. */
  bodyHtml?: string | null;
  /** The "Contact us" form while staff have it on (Website → Forms). */
  form?: WebsiteForm | null;
};

/**
 * /contact's view (brand UI contract `ContactRouteView`): Website → Page designs → Contact → Design 2 when chosen
 * and published (its admin sections), else Design 1. A brand with its own Design 2 view supplies its own route view.
 */
export async function ContactRoute({ t, locale, zoneCode, contact, bodyHtml, form }: ContactRouteProps) {
  const design2 = await loadD2Page("contact", locale, zoneCode);
  return design2 ? (
    <D2ContactPage t={t} sections={design2} contact={contact} bodyHtml={bodyHtml} form={form} zoneCode={zoneCode} />
  ) : (
    <ContactPageView t={t} contact={contact} bodyHtml={bodyHtml} form={form} zoneCode={zoneCode} />
  );
}
