"use client";

import type { ReviewText } from "../hooks/useReviewText";
import { useReviewsCopy } from "../i18n/reviewsCopy";

/** "Translated · Show Original" under a translated review; each brand passes its own look. */
export function ReviewTranslationNote({
  text,
  className,
  buttonClassName,
}: {
  text: ReviewText;
  className: string;
  buttonClassName: string;
}) {
  const t = useReviewsCopy();
  if (!text.hasTranslation) return null;
  return (
    <p className={className}>
      {text.showOriginal ? null : (
        <>
          <span>{t.translated}</span>
          <span aria-hidden="true"> · </span>
        </>
      )}
      <button type="button" className={buttonClassName} onClick={text.toggle}>
        {text.showOriginal ? t.showTranslation : t.showOriginal}
      </button>
    </p>
  );
}
