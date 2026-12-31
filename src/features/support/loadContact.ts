import { loadMarketFixedPage } from "@/features/site-pages/marketFixedPage";
import { pickContactPage } from "@/features/site-pages/utils/pickMarketPage";
import { fetchWebsiteForm } from "@/features/website-forms/api/websiteForm.service";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { fetchSupportContact } from "./api/supportContact.service";

/** What /contact shows in the request's market: its customer care, its own contact page and the form on that page. */
export async function loadContact() {
  const { zoneCode, locale: language } = await resolveRequestCatalogMarket();
  const [{ locale, page }, contact] = await Promise.all([
    loadMarketFixedPage("/contact", pickContactPage),
    // A failed read shows the page without the channels, never an error page.
    zoneCode ? fetchSupportContact(zoneCode, language).catch(() => null) : null,
  ]);
  // The form staff put on the page, else "Contact us" while it is on. As above: a failed read shows the channels alone.
  const form = zoneCode ? await fetchWebsiteForm(page?.formKey ?? "contact", zoneCode, locale).catch(() => null) : null;
  return { locale, page, contact, zoneCode, form };
}
