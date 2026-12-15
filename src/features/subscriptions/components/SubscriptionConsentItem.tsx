"use client";

import { useId, useState } from "react";
import { SideSheet } from "@/components/ui/SideSheet";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { surfaceCard } from "@/styles/shopChrome";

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
 * link that opens its full wording in a sheet (as Terms and Privacy links do), so the checkbox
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
  /** The document's title, the sheet's heading. */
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
  const headingId = useId();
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
      <SideSheet open={open} onClose={() => setOpen(false)} labelledBy={headingId}>
        {/* The page's cream with the wording in the shop's content card, as the return terms and
            the policy pages show legal text. */}
        <div className="flex h-full w-[min(100vw,480px)] flex-col bg-page">
          <div className="flex items-center justify-between gap-3 border-b border-[#E6DCCB] px-5 py-4">
            <h2 id={headingId} className="m-0 text-body-lg font-semibold text-[#2B1D17]">
              {title}
            </h2>
            <button
              type="button"
              className="cursor-pointer rounded-full border border-[#E6DCCB] bg-white px-3 py-1 text-label text-[#2B1D17]"
              onClick={() => setOpen(false)}
            >
              {t("subs.checkout.closeDocument")}
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <div
              className={`${surfaceCard} p-5 text-body-sm leading-[1.6] text-[#5A463C]`}
              lang={textLanguage ?? undefined}
              dir="auto"
            >
              <p className="m-0 whitespace-pre-line break-words">
                <LinkedText text={text} />
              </p>
            </div>
          </div>
        </div>
      </SideSheet>
    </>
  );
}
