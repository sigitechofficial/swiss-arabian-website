"use client";

import { useId, useLayoutEffect, useState, type ReactNode } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  compMoreButton,
  compMoreButtonEnd,
  compMoreRows,
  compMoreRowsCut,
  compMoreRowsFade,
  compMoreRowsShort,
  compMoreSpace,
  compMoreTextCut,
  compMoreTextInner,
  compMoreTextOpen,
  compText,
} from "@/styles/pdpChrome";

type Openable = { open: boolean; onOpenChange: (open: boolean) => void };

/** Whether `box` is cut off; measured again whenever its size changes (the phone accordion opening). */
function useCutOff(open: boolean, content: unknown) {
  const [box, setBox] = useState<HTMLElement | null>(null);
  const [cutOff, setCutOff] = useState(false);
  useLayoutEffect(() => {
    if (!box || open) return;
    const measure = () => {
      // The room kept for the button must not itself make a text "too long".
      const room = box.querySelector<HTMLElement>("[data-label]");
      if (room) room.style.display = "none";
      setCutOff(box.scrollHeight > box.clientHeight + 1);
      if (room) room.style.display = "";
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [box, content, open]);
  return [setBox, cutOff] as const;
}

function MoreButton({ open, onOpenChange, controls, className }: Openable & { controls: string; className: string }) {
  const t = useShopCopy();
  return (
    <button
      type="button"
      className={className}
      aria-expanded={open}
      aria-controls={controls}
      onClick={() => onOpenChange(!open)}
    >
      {open ? t("catalog.intro.less") : t("catalog.intro.more")}
    </button>
  );
}

/**
 * A text cut at five lines, with "Read more" at the end of the last one, and after its last word
 * when open (owner, 2026-12-27). The whole text stays in the page's HTML; a text that fits has no button.
 */
export function PdpReadMoreText({ text, open, onOpenChange }: Openable & { text: string }) {
  const t = useShopCopy();
  const id = useId();
  const [setBox, cutOff] = useCutOff(open, text);
  return (
    <div className={`relative ${compText}`}>
      <p ref={setBox} id={id} className={open ? compMoreTextOpen : compMoreTextCut}>
        <span className={open ? undefined : compMoreTextInner}>
          {cutOff && !open ? (
            // Keeps the button's width free at the end of the last line, so no letter lies under it.
            <span aria-hidden="true" className={compMoreSpace} data-label={t("catalog.intro.more")} />
          ) : null}
          {text}
        </span>
      </p>{" "}
      {cutOff || open ? (
        <MoreButton
          open={open}
          onOpenChange={onOpenChange}
          controls={id}
          className={open ? compMoreButton : `${compMoreButton} ${compMoreButtonEnd} bottom-0`}
        />
      ) : null}
    </div>
  );
}

/** The rows of a list shown before "Read more". */
const SHOWN_ROWS = 3;

/** The same for a list of `count` rows: three of them, the button at the end of the last one shown. */
export function PdpReadMoreRows({ count, open, onOpenChange, children }: Openable & { count: number; children: ReactNode }) {
  const id = useId();
  // Three rows can still be tall (a paragraph as a value): then the bottom fades out.
  const [setBox, tall] = useCutOff(open, children);
  const long = tall || count > SHOWN_ROWS;
  const look = open ? compMoreRows : `${compMoreRowsCut} ${count > SHOWN_ROWS ? compMoreRowsShort : ""} ${tall ? compMoreRowsFade : ""}`;
  return (
    <div className="relative">
      <div
        ref={setBox}
        id={id}
        className={look}
        // A link in the cut-off part that takes the keyboard's focus is never left out of sight.
        onFocus={tall && !open ? () => onOpenChange(true) : undefined}
      >
        {children}
      </div>
      {long || open ? (
        <MoreButton
          open={open}
          onOpenChange={onOpenChange}
          controls={id}
          className={`${compMoreButton} ${compMoreButtonEnd} bottom-2`}
        />
      ) : null}
    </div>
  );
}
