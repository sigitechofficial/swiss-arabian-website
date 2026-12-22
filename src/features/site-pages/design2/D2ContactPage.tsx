import type { SupportContact } from "@/features/support/api/supportContact.service";
import type { Translator } from "@/lib/i18n/messages";
import { D2Hero, D2SectionList } from "./D2Sections";
import type { D2Section } from "./sitePageSections";

/**
 * Contact us, Design 2: the photo header, the page's sections (help topics, quick links …) and the
 * market's customer-care channels (Markets → customer care: WhatsApp, email, phone, address, hours),
 * never typed into the page. Drawn only when the page has a published header (see `hasD2Hero`).
 */
export function D2ContactPage({
  t,
  sections,
  contact,
}: {
  t: Translator;
  sections: D2Section[];
  contact: SupportContact | null;
}) {
  const hero = sections.find((section) => section.type === "PAGE_HERO");
  if (!hero) return null;
  const [helpTopics, rest] = [
    sections.filter((section) => section.type === "HELP_TOPICS"),
    sections.filter((section) => section.type !== "HELP_TOPICS" && section.type !== "PAGE_HERO"),
  ];
  const channels = [
    contact?.whatsappUrl && contact.whatsapp
      ? { key: "whatsapp", title: t("support.whatsapp"), value: contact.whatsapp, href: contact.whatsappUrl, note: t("designPages.whatsappNote") }
      : null,
    contact?.emailUrl && contact.email
      ? { key: "email", title: t("support.email"), value: contact.email, href: contact.emailUrl, note: t("designPages.emailNote") }
      : null,
    contact?.phoneUrl && contact.phone
      ? { key: "call", title: t("support.call"), value: contact.phone, href: contact.phoneUrl, note: null }
      : null,
  ].filter((channel): channel is NonNullable<typeof channel> => channel !== null);

  return (
    <div className="bg-d2-ivory text-body-lg leading-6.75 text-d2-espresso">
      <D2Hero
        config={hero.config}
        breadcrumb={{ homeLabel: t("home"), label: hero.config.title, ariaLabel: t("designPages.breadcrumb") }}
      >
        {contact?.hours ? <p className="text-d2-on-dark">{t("support.hours", { hours: contact.hours })}</p> : null}
      </D2Hero>
      <D2SectionList sections={helpTopics} t={t} whatsappUrl={contact?.whatsappUrl ?? null} />
      {channels.length || contact?.address ? (
        <section
          aria-label={t("support.channels")}
          className="grid grid-cols-1 gap-10 d2-gutter py-16 sm:grid-cols-2 md:py-24 lg:grid-cols-3"
        >
          {channels.map((channel) => (
            <div key={channel.key} className="flex flex-col gap-2 border-t border-d2-line pt-6">
              <h2 className="d2-eyebrow text-d2-copper">{channel.title}</h2>
              <a
                className="text-title-sm leading-7.5 wrap-anywhere text-d2-copper underline underline-offset-2 hover:text-d2-copper-dark md:text-title"
                href={channel.href}
                {...(channel.key === "whatsapp" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                <bdi dir="ltr">{channel.value}</bdi>
              </a>
              {channel.note ? <p className="text-body-lg leading-6.75 text-d2-cocoa">{channel.note}</p> : null}
            </div>
          ))}
          {contact?.address ? (
            <div className="flex flex-col gap-2 border-t border-d2-line pt-6">
              <h2 className="d2-eyebrow text-d2-copper">{t("designPages.headOffice")}</h2>
              <p className="text-body-lg leading-6.75 whitespace-pre-line text-d2-cocoa">{contact.address}</p>
            </div>
          ) : null}
        </section>
      ) : null}
      <D2SectionList sections={rest} t={t} whatsappUrl={contact?.whatsappUrl ?? null} />
    </div>
  );
}
