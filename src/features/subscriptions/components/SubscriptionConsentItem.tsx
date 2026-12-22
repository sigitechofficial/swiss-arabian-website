"use client";

import { useId, useState } from "react";
import { ContentModal } from "@/components/ui/ContentModal";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { contentModalFooterButton } from "@/styles/shopChrome";

/** URLs in legal text become links; everything else stays plain text. */
function LinkedText({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s<>"')]+[^\s<>"').,;:])/g);
  return (
    <>
      {parts.map((part, index) =>
        /^https?:\/\//.test(part) ? (
          <a key={index} href={part} target="_blank" rel="noreferrer" className="break-all underline">
            {part}
          </a>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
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
        <div
          className="text-body-sm leading-[1.6] text-[#5A463C]"
          lang={textLanguage ?? undefined}
          dir="auto"
        >
          <p className="m-0 whitespace-pre-line break-words">
            <LinkedText text={text} />
          </p>
        </div>
      </ContentModal>
    </>
  );
}
