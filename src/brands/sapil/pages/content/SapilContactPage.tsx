"use client";

import { ChevronRight, CircleHelp, RotateCcw, Truck, type LucideIcon } from "lucide-react";
import { useSapilCopy } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";
import { Wrap, cx } from "../../ui";
import { AccountPanel } from "../../components/account/AccountChrome";
import { SapilContentCrumbs } from "../../components/content/SapilContentCrumbs";
import { SAPIL_PROSE } from "../../components/content/prose";
import { SapilLink } from "../../components/shared/SapilLink";
import type { ContactBlocks } from "../../components/content/contactBlocks";

/** Other help, as on the account and tracking pages (this page is the contact one). */
const HELP_LINKS: Array<{ href: string; label: SapilCopyKey; icon: LucideIcon }> = [
  { href: "/track", label: "account.dashTrack", icon: Truck },
  { href: "/faq", label: "account.dashFaq", icon: CircleHelp },
  { href: "/account/returns", label: "account.dashReturns", icon: RotateCcw },
];

/** Card text: the prose, a little smaller, links in navy. */
const CARD_PROSE = cx(SAPIL_PROSE, "!text-[14px] !leading-[1.7] [&>*+*]:!mt-[.5em] [&_h3]:!text-[17px] [&_h4]:!text-[15px]");

/**
 * Sapil's contact page (a site page whose template is "contact"), in the account pages' layout:
 * a sand band above the footer, the title with the text's intro, then one card per part of the
 * admin's text (its headings and bold labels: "Head office", "Customer care" …) with the part's
 * icon, emails and phone numbers as links, and the other help beside it. The text itself is the
 * market's, from Pages & policies.
 */
export function SapilContactPage({ title, content }: { title: string; content: ContactBlocks }) {
  const t = useSapilCopy();
  const { intro, blocks } = content;
  return (
    <div className="flex-1 bg-sapil-sand border-b border-sapil-line-2">
      <Wrap className="pb-[64px] max-900:pb-[48px]">
        <SapilContentCrumbs current={title} />
        <header className="pt-[16px] pb-[28px]">
          <p className="mb-[10px] text-[11px] font-[600] uppercase tracking-[.18em] text-sapil-accent">{t("content.faqEyebrow")}</p>
          <h1 className="font-sapil-display text-[clamp(1.45rem,2.2vw,1.85rem)] leading-[1.08] tracking-[-0.015em]">{title}</h1>
          {intro ? (
            <div className={cx(SAPIL_PROSE, "mt-[12px] max-w-[60ch] !text-[13px] !leading-[1.6]")} dangerouslySetInnerHTML={{ __html: intro }} />
          ) : null}
        </header>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(280px,340px)] items-start gap-[clamp(20px,3vw,32px)] max-900:grid-cols-[minmax(0,1fr)]">
          <div className="grid grid-cols-2 gap-[clamp(16px,2vw,24px)] max-1100:grid-cols-[minmax(0,1fr)]">
            {blocks.map((block, i) => (
              <AccountPanel
                key={`${i}-${block.title}`}
                id={`contact-${i}`}
                title={block.title}
                // An odd count: the first part (usually "Get in touch") spans the row.
                className={blocks.length % 2 === 1 && i === 0 ? "col-span-2 max-1100:col-span-1" : undefined}
              >
                <div className="flex items-start gap-[16px] px-[24px] py-[20px] max-600:px-[20px]">
                  {block.icon ? (
                    <span
                      aria-hidden="true"
                      className="grid size-[48px] shrink-0 place-items-center overflow-hidden rounded-full bg-sapil-accent-soft [&_img]:size-[28px] [&_img]:object-contain [&_img]:mix-blend-multiply"
                      dangerouslySetInnerHTML={{ __html: block.icon }}
                    />
                  ) : null}
                  <div className={cx(CARD_PROSE, "min-w-0 flex-1")} dangerouslySetInnerHTML={{ __html: block.html }} />
                </div>
              </AccountPanel>
            ))}
          </div>
          <AccountPanel id="contact-help" title={t("account.dashHelp")}>
            <ul className="list-none [&_li+li]:border-t [&_li+li]:border-sapil-line">
              {HELP_LINKS.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <SapilLink
                    href={href}
                    className="flex items-center gap-[12px] px-[24px] py-[14px] text-[13px] font-[500] [transition:background-color_.2s] hover:bg-sapil-paper max-600:px-[20px]"
                  >
                    <Icon size={17} strokeWidth={1.6} aria-hidden="true" className="shrink-0 text-sapil-accent" />
                    {t(label)}
                    <ChevronRight size={15} aria-hidden="true" className="ms-auto shrink-0 text-[rgba(30,27,24,.3)] rtl:rotate-180" />
                  </SapilLink>
                </li>
              ))}
            </ul>
          </AccountPanel>
        </div>
      </Wrap>
    </div>
  );
}
