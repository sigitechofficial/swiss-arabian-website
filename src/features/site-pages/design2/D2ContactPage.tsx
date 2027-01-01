import type { CSSProperties } from "react";
import { readingFontStack } from "@/fonts/readingFont";
import type { SupportContact } from "@/features/support/api/supportContact.service";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ContactTextCards } from "@/features/site-pages/contactText/ContactTextCards";
import { FormCard } from "@/features/website-forms/components/FormCard";
import type { WebsiteForm } from "@/features/website-forms/types";
import { sanitizePageHtml } from "@/lib/html/sanitizePageHtml";
import type { Translator } from "@/lib/i18n/messages";
import { D2Hero, D2SectionList } from "./D2Sections";
import type { D2Section } from "./sitePageSections";

/** Whether two phone numbers are the same number (digits only: "+971 800 6177" = "+9718006177"). */
export function sameNumber(a: string | null | undefined, b: string | null | undefined): boolean {
  const digits = (value: string | null | undefined) => (value ?? "").replace(/\D/g, "");
  return digits(a) !== "" && digits(a) === digits(b);
}

function breakAfterAt(value: string) {
  const at = value.indexOf("@");
  if (at < 0) return value;
  return (
    <>
      {value.slice(0, at + 1)}
      <wbr />
      {value.slice(at + 1)}
    </>
  );
}

export function D2ContactPage({
  t,
  sections,
  contact,
  bodyHtml,
  form,
  zoneCode,
}: {
  t: Translator;
  sections: D2Section[];
  contact: SupportContact | null;
  /** The market's contact page text (Pages & policies), or nothing. */
  bodyHtml?: string | null;
  /** The "Contact us" form while staff have it on (Website → Forms). */
  form?: WebsiteForm | null;
  zoneCode?: string | null;
}) {
  // The page's own contact text repeats customer care's details (WhatsApp, email, head office);
  // once customer care holds all of them they are shown above, so the text is not shown twice.
  const careComplete = Boolean(contact?.email && (contact.whatsapp || contact.phone) && contact.address);
  const clean = careComplete ? null : sanitizePageHtml(bodyHtml, { demoteH1: true });
  const hero = sections.find((section) => section.type === "PAGE_HERO");
  if (!hero) return null;
  // The help picker (HELP_TOPICS) is not shown on this page; every other section is.
  const rest = sections.filter((section) => section.type !== "HELP_TOPICS" && section.type !== "PAGE_HERO");
  const channels = [
    contact?.whatsappUrl && contact.whatsapp
      ? {
          key: "whatsapp",
          title: t("support.whatsapp"),
          value: contact.whatsapp,
          href: contact.whatsappUrl,
          note: t("designPages.whatsappNote"),
        }
      : null,
    contact?.emailUrl && contact.email
      ? {
          key: "email",
          title: t("support.email"),
          value: contact.email,
          href: contact.emailUrl,
          note: t("designPages.emailNote"),
        }
      : null,
    // One column for one number: the design shows WhatsApp alone when the phone is the same number.
    contact?.phoneUrl && contact.phone && !sameNumber(contact.phone, contact.whatsapp)
      ? {
          key: "call",
          title: t("support.call"),
          value: contact.phone,
          href: contact.phoneUrl,
          note: null,
        }
      : null,
  ].filter(
    (channel): channel is NonNullable<typeof channel> => channel !== null,
  );

  return (
    <div
      // The whole page in the reading font, Outfit, as the FAQ, the policies and Our story (design2.css, d2-reading d2-reading-all).
      style={{ "--font-reading": readingFontStack } as CSSProperties}
      className="d2-reading d2-reading-all medium-only bg-d2-ivory text-body leading-6 text-d2-espresso"
    >
      <D2Hero
        compact
        smallTitle
        config={hero.config}
        breadcrumb={{
          homeLabel: t("home"),
          label: hero.config.title,
          ariaLabel: t("designPages.breadcrumb"),
        }}
      >
        {contact?.hours ? (
          <p className="text-body leading-6 text-d2-on-dark">
            {t("support.hours", { hours: contact.hours })}
          </p>
        ) : null}
      </D2Hero>
      {/* The "What do you need help with?" picker is not shown here (owner 2027-01-01: "remove this"); the
          details and the form answer it. Its section stays in the admin. */}
      {/* Two columns (owner 2027-01-01): how to reach us on one side, the form on the other; phones: one under the other. */}
      <div
        className={`d2-gutter grid grid-cols-1 items-start gap-x-8 gap-y-6 py-7 md:py-9 ${form && zoneCode ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" : ""}`}
      >
        <div className="grid min-w-0 gap-5">
          {channels.length || contact?.address ? (
            // The market's customer-care channels as the cards beside them: a line icon, a heading in the
            // shop's words (owner 2027-01-01: "why all caps, why no icon"), the address or number as stored.
            <section aria-label={t("support.channels")} className="grid grid-cols-1 gap-4">
              {channels.map((channel) => {
                const Icon = CHANNEL_ICON[channel.key as keyof typeof CHANNEL_ICON] ?? Mail;
                return (
                  <div key={channel.key} className="flex items-start gap-4 rounded-2xl bg-white p-5">
                    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-copper/8 text-copper">
                      <Icon size={18} strokeWidth={1.6} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className="m-0 text-body leading-6 font-medium text-d2-espresso">{channel.title}</h2>
                      <a
                        className="mt-0.5 inline-block text-body leading-6 wrap-break-word text-d2-copper underline underline-offset-2 hover:text-d2-copper-dark"
                        href={channel.href}
                        {...(channel.key === "whatsapp" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      >
                        {/* An address too long for its column breaks after the "@", never inside a word. */}
                        <bdi dir="ltr">{breakAfterAt(channel.value)}</bdi>
                      </a>
                      {channel.note ? <p className="m-0 mt-0.5 text-body leading-6 text-pretty text-d2-cocoa">{channel.note}</p> : null}
                    </div>
                  </div>
                );
              })}
              {contact?.address ? (
                <div className="flex items-start gap-4 rounded-2xl bg-white p-5">
                  <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-copper/8 text-copper">
                    <MapPin size={18} strokeWidth={1.6} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="m-0 text-body leading-6 font-medium text-d2-espresso">{t("designPages.headOffice")}</h2>
                    <p className="m-0 mt-0.5 text-body leading-6 whitespace-pre-line text-d2-cocoa">{contact.address}</p>
                  </div>
                </div>
              ) : null}
            </section>
          ) : null}
          {clean ? <ContactTextCards html={clean} stacked={Boolean(form && zoneCode)} /> : null}
        </div>
        {form && zoneCode ? <FormCard form={form} zoneCode={zoneCode} title={t("forms.railTitle.contact")} wideTexts className="lg:sticky lg:top-[calc(var(--site-header-h,9.25rem)+1rem)]" /> : null}
      </div>
      <D2SectionList
        sections={rest}
        t={t}
        whatsappUrl={contact?.whatsappUrl ?? null}
        dense
      />
    </div>
  );
}

/** Each customer-care channel's line icon. */
const CHANNEL_ICON = { whatsapp: MessageCircle, email: Mail, call: Phone } as const;
