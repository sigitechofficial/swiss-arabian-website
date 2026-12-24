"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { cardDesignsShown } from "./onDevSite";

/** Footer link to the card comparison, for the team to choose from. Remove with the page. */
export function CardDesignsLink({ className }: { className?: string }) {
  if (!cardDesignsShown()) return null;
  return (
    <LocaleLink href="/card-designs" className={`underline underline-offset-2 ${className ?? ""}`}>
      Card designs
    </LocaleLink>
  );
}
