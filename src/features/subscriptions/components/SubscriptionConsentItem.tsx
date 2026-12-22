"use client";

import { useId, useState } from "react";
import { ContentModal } from "@/components/ui/ContentModal";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { contentModalFooterButton } from "@/styles/shopChrome";
import { readLegalDocument, withoutRepeatedTitle } from "../utils/legalDocument";

const LINK = /(https?:\/\/[^\s<>"')]+[^\s<>"').,;:]|[^\s<>"'(),;:]+@[^\s<>"'(),;:]+\.[A-Za-z]{2,})/g;

/** Web addresses and emails in legal text become small tappable chips; everything else is text. */
function LinkedText({ text }: { text: string }) {
  const parts = text.split(LINK);
  return (
    <>
      {parts.map((part, index) => {
        const web = /^https?:\/\//.test(part);
        const mail = !web && /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(part);
        if (!web && !mail) return <span key={index}>{part}</span>;
        return (
          <a
            key={index}
            href={web ? part : `mailto:${part}`}
            target={web ? "_blank" : undefined}
            rel={web ? "noreferrer" : undefined}
            dir="ltr"
            className="mx-0.5 inline-flex max-w-full items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--copper)_9%,white)] px-2 py-0.5 align-middle text-caption font-medium text-[var(--copper)] no-underline hover:bg-[color-mix(in_srgb,var(--copper)_16%,white)]"
          >
            <svg viewBox="0 0 16 16" className="size-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              {web ? (
                <path d="M6.5 9.5 9.5 6.5M7 4.5l1-1a2.5 2.5 0 0 1 3.5 3.5l-1 1M9 11.5l-1 1A2.5 2.5 0 0 1 4.5 9l1-1" strokeLinecap="round" />
              ) : (
                <>
                  <rect x="2" y="3.5" width="12" height="9" rx="1.5" />
                  <path d="m2.5 4.5 5.5 4 5.5-4" />
                </>
              )}
            </svg>
            <bdi className="break-all">{web ? part.replace(/^https?:\/\//, "") : part}</bdi>
          </a>
        );
      })}
    </>
  );
}

/**
 * The document drawn as it is built (owner 2026-12-22: clean, "just not look like a lot of
 * text"): its title with a document mark, then each numbered section on a timeline, a numbered
 * dot, its heading in bold, its paragraphs, and lists as ticked rows. Text that is not numbered
 * sections is shown as written.
 */
function LegalDocumentView({
  text,
  textLanguage,
  title,
}: {
  text: string;
  textLanguage?: string | null;
  /** The modal's heading: a first line that repeats it ("Subscription agreement: X") shows just X. */
  title: string;
}) {
  const doc = readLegalDocument(text);
  const intro = withoutRepeatedTitle(doc.intro, title);
  return (
    <div className="text-body-sm leading-[1.6] text-sa-secondary" lang={textLanguage ?? undefined} dir="auto">
      {intro ? (
        <div className="mb-5 flex items-center gap-3 rounded-2xl bg-section-soft px-4 py-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-[var(--copper)] shadow-[0_1px_2px_rgba(43,29,23,0.08)]">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 3h7l4 4v14H7z" />
              <path d="M14 3v4h4M10 12h5M10 15.5h5" />
            </svg>
          </span>
          <p className="m-0 whitespace-pre-line font-semibold text-sa-primary">
            <LinkedText text={intro} />
          </p>
        </div>
      ) : null}
      {doc.sections.length > 0 ? (
        <ol className="m-0 list-none p-0">
          {doc.sections.map((section, index) => (
            <li key={`${section.number}-${index}`} className="relative flex gap-3.5 pb-5 last:pb-0">
              {/* The timeline: a line from this dot down to the next. */}
              {index < doc.sections.length - 1 ? (
                <span aria-hidden="true" className="absolute inset-s-[13.5px] top-8 bottom-1 w-px bg-sa-border" />
              ) : null}
              <span
                aria-hidden="true"
                className="relative z-[1] flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--copper)] text-caption font-semibold text-white"
              >
                {section.number}
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                {section.heading ? (
                  <h3 className="m-0 text-body-sm font-semibold text-sa-primary">
                    <span className="sr-only">{section.number}. </span>
                    {section.heading}
                  </h3>
                ) : null}
                {section.blocks.map((block, blockIndex) =>
                  block.kind === "text" ? (
                    <p key={blockIndex} className="m-0 mt-1.5 break-words">
                      <LinkedText text={block.text} />
                    </p>
                  ) : (
                    <ul key={blockIndex} className="m-0 mt-2 flex list-none flex-col gap-1.5 rounded-xl bg-section-soft p-3">
                      {block.items.map((item, itemIndex) => (
                        <li key={itemIndex} className="flex items-start gap-2">
                          <svg viewBox="0 0 16 16" className="mt-1 size-3.5 shrink-0 text-[var(--copper)]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="m3.5 8.5 3 3 6-7" />
                          </svg>
                          <span className="min-w-0 break-words">
                            <LinkedText text={item} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  ),
                )}
              </div>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}

/**
 * U6/U74: one legal document as one agree line. The document's name inside the sentence is the
 * link that opens its full wording in a modal over the page, so the checkbox
 * reads as one plain sentence and the long text is one tap away. The sentence is one message
 * with a {doc} placeholder (TextWithLinks), so each language keeps its own word order.
 */
export function ConsentItem({
  title,
  agreeText,
  docLabel,
  text,
  textLanguage,
  checked,
  onChange,
  locked = false,
}: {
  /** The document's title, the modal's heading. */
  title: string;
  /** The agree sentence made with linkSlots(["doc"]). */
  agreeText: string;
  docLabel: string;
  text: string;
  textLanguage?: string | null;
  checked: boolean;
  onChange: (value: boolean) => void;
  /** Already accepted and recorded (the payment step is open): shown ticked, not changeable. */
  locked?: boolean;
}) {
  const t = useShopCopy();
  const [open, setOpen] = useState(false);
  const sentenceId = useId();
  return (
    <>
      <label className="flex items-start gap-3 text-body-sm leading-[1.5] text-[#2B1D17]">
        <input
          type="checkbox"
          className="mt-[3px] size-4 shrink-0 accent-[#8E4636]"
          // U54: named by its sentence (a label holding a button is not named reliably).
          aria-labelledby={sentenceId}
          checked={checked || locked}
          // Locked: still drawn ticked in the brand colour (a disabled box is greyed and reads as
          // unticked), announced as unavailable, and a click changes nothing.
          aria-disabled={locked || undefined}
          onChange={(event) => {
            if (!locked) onChange(event.target.checked);
          }}
        />
        <span id={sentenceId} className="min-w-0">
          <TextWithLinks
            text={agreeText}
            links={{
              doc: (
                <button
                  type="button"
                  className="cursor-pointer border-0 bg-transparent p-0 font-medium text-[#8E4636] underline underline-offset-2"
                  title={t("subs.checkout.readFullText")}
                  onClick={(event) => {
                    // The link opens the document; it does not tick the box.
                    event.preventDefault();
                    setOpen(true);
                  }}
                >
                  {docLabel}
                </button>
              ),
            }}
          />
        </span>
      </label>
      {/* Owner 2026-12-22: the wording opens over the page (a centred panel; on phones a sheet with its
          own header), with a clear Close, so the shopper reads it and goes straight back to the form. */}
      <ContentModal
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        closeLabel={t("subs.checkout.closeDocument")}
        size="md"
        tall
        footer={
          <button type="button" className={contentModalFooterButton} onClick={() => setOpen(false)}>
            {t("subs.checkout.closeDocument")}
          </button>
        }
      >
        <LegalDocumentView text={text} textLanguage={textLanguage} title={title} />
      </ContentModal>
    </>
  );
}
