"use client";

import type { Ref } from "react";
import { sanitizeCatalogHtml } from "@/features/catalog/utils/catalogHtml";

/** A collection description written as HTML ("<p>…</p>"), cleaned before it is shown. Loaded only for those. */
export default function CatalogIntroHtml({
  intro,
  className,
  introRef,
}: {
  intro: string;
  className: string;
  introRef: Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={introRef}
      id="collection-intro"
      className={`${className} [&_p]:m-0 [&_p+p]:mt-3 [&_ul]:list-disc [&_ul]:ps-5`}
      dangerouslySetInnerHTML={{ __html: sanitizeCatalogHtml(intro) }}
    />
  );
}
