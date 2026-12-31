import type { ReactNode } from "react";
import type { SupportContact } from "@/features/support/api/supportContact.service";
import { contactSections } from "@/features/support/utils/contactSections";
import { sanitizePageHtml } from "@/lib/html/sanitizePageHtml";
import type { Translator } from "@/lib/i18n/messages";
import { D2Hero, D2SectionList } from "./D2Sections";
import type { D2Section } from "./sitePageSections";

/**
 * Contact us, Design 2: the photo banner, the page's sections (help topics, quick links …), the
 * market's customer-care channels (Markets → customer care: WhatsApp, email, phone, address, hours)
 * and the market's own contact text (Pages & policies), as Design 1 shows them: Design 2 changes
 * the layout, never what the page says. Small type, tight spacing, no lines between the parts and
 * nothing heavier than medium (owner, 2026-12-31). Drawn only when the page has a published banner.
 */

/** The market's contact text as Design 2 cards: a section is a card, a row of blocks a row of cards. */
const d2ContactBody = [
  "site-page-body",
  "[&>div]:m-0! [&>div+div]:mt-3!",
  "[&>div:not(:has(>div))]:rounded-2xl [&>div:not(:has(>div))]:bg-white",
  "[&>div:not(:has(>div))]:p-4 md:[&>div:not(:has(>div))]:p-5",
  "[&>div:has(>div)]:grid [&>div:has(>div)]:gap-3 sm:[&>div:has(>div)]:grid-cols-2",
  "[&>div>div]:rounded-2xl [&>div>div]:bg-white",
  "[&>div>div]:p-4 [&>div>div>*+*]:mt-1!",
  "[&>div>div_img]:size-12! [&>div>div_img]:rounded-none! [&>div>div_img]:object-contain",
  "[&_div>h2:first-child]:mt-0! [&_div>h3:first-child]:mt-0!",
  "[&_h2]:text-caption! [&_h2]:font-medium! [&_h2]:tracking-[0.16em]! [&_h2]:uppercase! [&_h2]:text-d2-copper!",
  "[&_h3]:text-caption! [&_h3]:font-medium! [&_h3]:tracking-[0.16em]! [&_h3]:uppercase! [&_h3]:text-d2-copper!",
  "[&_p]:text-label! [&_p]:leading-5! [&_p]:text-d2-cocoa!",
  "[&_a]:text-d2-copper! [&_a]:underline! [&_a]:underline-offset-2!",
].join(" ");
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
}: {
  t: Translator;
  sections: D2Section[];
  contact: SupportContact | null;
  /** The market's contact page text (Pages & policies), or nothing. */
  bodyHtml?: string | null;
  /** The form staff put on the contact page, in its card. */
  form?: ReactNode;
}) {
  // The page's own contact text repeats customer care's details (WhatsApp, email, head office);
  // once customer care holds all of them they are shown above, so the text is not shown twice.
  const careComplete = Boolean(contact?.email && (contact.whatsapp || contact.phone) && contact.address);
  const clean = careComplete ? null : sanitizePageHtml(bodyHtml, { demoteH1: true });
  const body = clean ? contactSections(clean) : clean;
  const hero = sections.find((section) => section.type === "PAGE_HERO");
  if (!hero) return null;
  const [helpTopics, rest] = [
    sections.filter((section) => section.type === "HELP_TOPICS"),
    sections.filter(
      (section) =>
        section.type !== "HELP_TOPICS" && section.type !== "PAGE_HERO",
    ),
  ];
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
    <div className="medium-only bg-d2-ivory text-label leading-5 text-d2-espresso">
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
          <p className="text-label leading-5 text-d2-on-dark md:text-body-sm md:leading-5.5">
            {t("support.hours", { hours: contact.hours })}
          </p>
        ) : null}
      </D2Hero>
      <D2SectionList
        sections={helpTopics}
        t={t}
        whatsappUrl={contact?.whatsappUrl ?? null}
        dense
      />
      {channels.length || contact?.address ? (
        <section
          aria-label={t("support.channels")}
          className="grid grid-cols-1 gap-x-8 gap-y-5 d2-gutter py-7 sm:grid-cols-2 md:py-9 lg:grid-cols-3"
        >
          {channels.map((channel) => (
            <div
              key={channel.key}
              className="flex flex-col"
            >
              <h2 className="d2-eyebrow text-d2-copper">{channel.title}</h2>
              <a
                className="flex min-h-11 items-center self-start text-body leading-5.5 wrap-break-word text-d2-copper underline underline-offset-2 hover:text-d2-copper-dark"
                href={channel.href}
                {...(channel.key === "whatsapp"
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
              >
                {/* An address too long for its column breaks after the "@", never inside a word. */}
                <bdi dir="ltr">{breakAfterAt(channel.value)}</bdi>
              </a>
              {channel.note ? (
                <p className="text-label leading-5 text-pretty text-d2-cocoa">
                  {channel.note}
                </p>
              ) : null}
            </div>
          ))}
          {contact?.address ? (
            <div className="flex flex-col">
              <h2 className="d2-eyebrow text-d2-copper">
                {t("designPages.headOffice")}
              </h2>
              <p className="mt-3 text-label leading-5 whitespace-pre-line text-d2-cocoa">
                {contact.address}
              </p>
            </div>
          ) : null}
        </section>
      ) : null}
      {form ? <div className="d2-gutter pb-8 md:pb-10">{form}</div> : null}
      {body ? (
        <section className="d2-gutter pb-8 md:pb-10">
          <div
            className={d2ContactBody}
            dangerouslySetInnerHTML={{ __html: body }}
          />
        </section>
      ) : null}
      <D2SectionList
        sections={rest}
        t={t}
        whatsappUrl={contact?.whatsappUrl ?? null}
        dense
      />
    </div>
  );
}
