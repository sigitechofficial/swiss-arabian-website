"use client";

import { useCopyText } from "@/lib/browser/useCopyText";
import { buttonClass } from "../../ui/Button";
import { cx } from "../../ui/shared";
import { useSapilCopy } from "../../i18n/SapilCopy";

/** "Copy order number". */
export function CopyValue({ value, className }: { value: string; className?: string }) {
  const t = useSapilCopy();
  const { copied, copy } = useCopyText(value);
  return (
    <button
      type="button"
      onClick={copy}
      className={cx(buttonClass("link"), "!text-[12px] normal-case tracking-normal", className)}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="hidden max-900:block w-[14px] h-[14px]">
        <rect x="9" y="9" width="11" height="11" rx="2" />
        <path d="M5 15V6a2 2 0 0 1 2-2h9" />
      </svg>
      <span aria-live="polite">{copied ? t("account.odCopied") : t("account.odCopy")}</span>
    </button>
  );
}
