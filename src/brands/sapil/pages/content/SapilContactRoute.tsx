import type { ContactRouteProps } from "@/features/support/components/ContactRoute";
import { sanitizePageHtml } from "@/lib/html/sanitizePageHtml";
import { pageDesign } from "@/lib/site/pageDesigns";
import { contactBlocks, linkContactDetails } from "@/features/site-pages/contactText/contactBlocks";
import { FormCard } from "@/features/website-forms/components/FormCard";
import { ContactV2Page } from "../../v2/shop/ContactV2Page";
import { SapilContactPage, type SapilContactChannels } from "./SapilContactPage";

/**
 * Sapil's /contact (`ContactRouteView`): Website → Page designs → Contact. Design 1 is Sapil's own contact
 * page (owner 2027-01-01: it was the shared Swiss Arabian page, with the imported clip-art and capitals):
 * the market's customer-care channels, then its contact text as cards. Design 2 is the v2 page
 * (owner 2026-12-30). Both from the same customer-care details and page text.
 */
export async function SapilContactRoute({ design, ...props }: ContactRouteProps & { design?: number }) {
  const form =
    props.form && props.zoneCode ? (
      <FormCard form={props.form} zoneCode={props.zoneCode} title={props.t("forms.railTitle.contact")} wideTexts />
    ) : null;
  if ((design ?? (await pageDesign("contact"))) === 2) return <ContactV2Page t={props.t} contact={props.contact} bodyHtml={props.bodyHtml} form={form} />;
  const { t, contact } = props;
  const links: SapilContactChannels["links"] = [];
  if (contact?.whatsappUrl) {
    links.push({
      kind: "whatsapp",
      label: t("support.whatsapp"),
      value: contact.whatsapp && !/^https?:/i.test(contact.whatsapp) ? contact.whatsapp : null,
      href: contact.whatsappUrl,
    });
  }
  if (contact?.phoneUrl) links.push({ kind: "call", label: t("support.call"), value: contact.phone, href: contact.phoneUrl });
  if (contact?.emailUrl) links.push({ kind: "email", label: t("support.email"), value: contact.email, href: contact.emailUrl });
  const channels: SapilContactChannels = {
    title: t("support.channels"),
    links,
    hours: contact?.hours ? t("support.hours", { hours: contact.hours }) : null,
    none: links.length ? null : { text: t("support.none"), track: t("support.trackOrder"), faq: t("support.faq") },
  };
  const body = sanitizePageHtml(props.bodyHtml, { demoteH1: true });
  const content = body ? contactBlocks(linkContactDetails(body)) : { intro: "", blocks: [] };
  // No channels in the settings, but the page text gives a phone or email: no "details are being
  // updated" card beside the details themselves.
  const textReaches = content.blocks.some((block) => /href="(?:mailto:|tel:)/i.test(block.html));
  return (
    <SapilContactPage
      title={t("contact")}
      lede={t("support.intro")}
      channels={links.length || !textReaches ? channels : undefined}
      content={content}
      form={form}
    />
  );
}
