"use client";

import {
  CircleHelp,
  Clock,
  Mail,
  MessageCircle,
  Phone,
  RotateCcw,
  Truck,
} from "lucide-react";
import { titleWords } from "@/lib/i18n/wordCase";
import { Wrap, cx } from "../../ui";
import { SapilLink } from "../../components/commerce/shared";
import { AccountPanel, HelpLinksPanel, type HelpLink } from "../../components/account/AccountChrome";
import { SapilContentCrumbs } from "../../components/content/SapilContentCrumbs";
import { SAPIL_PROSE } from "../../components/content/prose";
import type { ContactBlocks } from "@/features/site-pages/contactText/contactBlocks";
import { contactBlockIcon } from "@/features/site-pages/contactText/contactBlockIcon";
import { SAPIL_FORM_THEME } from "../../components/content/sapilFormTheme";
import type { ReactNode } from "react";

/** Other help, as on the account and tracking pages (this page is the contact one). */
const HELP_LINKS: HelpLink[] = [
  { href: "/track", label: "account.dashTrack", icon: Truck },
  { href: "/faq", label: "account.dashFaq", icon: CircleHelp },
  { href: "/account/returns", label: "account.dashReturns", icon: RotateCcw },
];

/** Card text: the prose, a little smaller, links in the accent colour. */
const CARD_PROSE = cx(SAPIL_PROSE, "!text-[14px] !leading-[1.7] [&>*+*]:!mt-[.5em] [&_h3]:!text-[15px] [&_h4]:!text-[14px] [overflow-wrap:anywhere]");

/** A card's icon: one line icon in a soft accent circle, Sapil's own (never the imported page's pictures). */
const ICON_RING = "grid size-[44px] shrink-0 place-items-center rounded-full bg-sapil-accent-soft text-sapil-accent";


/** The market's customer-care channels (its settings), worded by the shop's messages on the server. */
export type SapilContactChannels = {
  title: string;
  links: { kind: "whatsapp" | "call" | "email"; label: string; value: string | null; href: string }[];
  hours: string | null;
  /** No channel set: what to do instead. */
  none: { text: string; track: string; faq: string } | null;
};

const CHANNEL_ICON = { whatsapp: MessageCircle, call: Phone, email: Mail } as const;

/**
 * Sapil's contact page, in the account pages' layout: a sand band above the footer, the title and
 * intro, the market's customer-care channels, then one card per part of the market's own contact
 * text (Pages & policies: "Get in touch", "Head office", "Customer care"…) with emails and phone
 * numbers as links, and the other help beside them. Headings typed in capitals read in title case
 * (owner 2027-01-01: no capitals on Sapil); the imported pages' clip-art pictures are replaced by
 * Sapil's line icons.
 */
export function SapilContactPage({
  title,
  lede,
  channels,
  content,
  form,
}: {
  title: string;
  /** The shop's own one-line intro, shown before the text's intro. */
  lede?: string;
  channels?: SapilContactChannels;
  content: ContactBlocks;
  /** The "Contact us" form while staff have it on, under the contact cards. */
  form?: ReactNode;
}) {
  const { intro, blocks } = content;
  const count = blocks.length + (channels ? 1 : 0);
  // An odd count: the first card spans the row.
  const span = (i: number) => (count % 2 === 1 && i === 0 ? "col-span-2 max-760:col-span-1" : undefined);
  return (
    <div className="flex-1 bg-sapil-sand border-b border-sapil-line-2">
      <Wrap className="pb-[48px] max-900:pb-[32px]">
        <SapilContentCrumbs current={title} />
        <header className="pt-[16px] pb-[28px]">
          <h1 className="font-sapil-display text-[clamp(1.16rem,1.76vw,1.48rem)] leading-[1.08]">{title}</h1>
          {lede ? <p className="mt-[10px] max-w-[60ch] text-[14px] leading-[1.6] text-sapil-ink-2">{lede}</p> : null}
          {intro ? (
            <div className={cx(SAPIL_PROSE, "mt-[10px] max-w-[60ch] !text-[13px] !leading-[1.6]")} dangerouslySetInnerHTML={{ __html: intro }} />
          ) : null}
        </header>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(280px,340px)] items-start gap-[clamp(20px,3vw,32px)] max-1280:grid-cols-[minmax(0,1fr)]">
          <div className="grid min-w-0 grid-cols-2 gap-[clamp(16px,2vw,24px)] max-760:grid-cols-[minmax(0,1fr)]">
            {channels ? <ChannelsCard channels={channels} className={span(0)} /> : null}
            {blocks.map((block, i) => {
              const Icon = contactBlockIcon(block.html);
              return (
                <AccountPanel
                  key={`${i}-${block.title}`}
                  id={`contact-${i}`}
                  title={titleWords(block.title)}
                  className={span(i + (channels ? 1 : 0))}
                >
                  <div className="flex items-start gap-[16px] px-[24px] py-[20px] max-600:px-[20px]">
                    <span aria-hidden="true" className={ICON_RING}>
                      <Icon size={20} strokeWidth={1.6} />
                    </span>
                    <div className={cx(CARD_PROSE, "min-w-0 flex-1")} dangerouslySetInnerHTML={{ __html: block.html }} />
                  </div>
                </AccountPanel>
              );
            })}
            {form ? <div className={cx("col-span-2 max-760:col-span-1 [&_form]:!rounded-sapil [&_form]:!border [&_form]:!border-sapil-line", SAPIL_FORM_THEME)}>{form}</div> : null}
          </div>
          <HelpLinksPanel id="contact-help" links={HELP_LINKS} note={false} />
        </div>
      </Wrap>
    </div>
  );
}

/** WhatsApp, call and email as rows with their numbers as entered, left to right; then the hours. */
function ChannelsCard({ channels, className }: { channels: SapilContactChannels; className?: string }) {
  return (
    <AccountPanel id="contact-channels" title={channels.title} className={className}>
      {channels.links.length ? (
        <ul className="list-none [&_li+li]:border-t [&_li+li]:border-sapil-line">
          {channels.links.map((link) => {
            const Icon = CHANNEL_ICON[link.kind];
            return (
              <li key={link.kind}>
                <a
                  href={link.href}
                  {...(link.kind === "whatsapp" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="flex items-center gap-[14px] px-[24px] py-[14px] [transition:background-color_.2s] hover:bg-sapil-sand max-600:px-[20px]"
                >
                  <span aria-hidden="true" className={ICON_RING}>
                    <Icon size={20} strokeWidth={1.6} />
                  </span>
                  <span className="grid min-w-0">
                    <span className="text-[14px] font-[500]">{link.label}</span>
                    {link.value ? (
                      <bdi dir="ltr" className="text-[13px] text-sapil-ink-2 text-start">
                        {link.value}
                      </bdi>
                    ) : null}
                  </span>
                </a>
              </li>
            );
          })}
          {channels.hours ? (
            <li className="flex items-center gap-[14px] px-[24px] py-[14px] text-[13px] text-sapil-ink-2 max-600:px-[20px]">
              <span aria-hidden="true" className={ICON_RING}>
                <Clock size={20} strokeWidth={1.6} />
              </span>
              {channels.hours}
            </li>
          ) : null}
        </ul>
      ) : channels.none ? (
        <p className="px-[24px] py-[20px] text-[14px] leading-[1.7] text-sapil-ink-2 max-600:px-[20px] [&_a]:font-[500] [&_a]:text-sapil-accent [&_a]:underline [&_a]:underline-offset-[3px]">
          {channels.none.text} <SapilLink href="/track">{channels.none.track}</SapilLink> ·{" "}
          <SapilLink href="/faq">{channels.none.faq}</SapilLink>
        </p>
      ) : null}
    </AccountPanel>
  );
}
