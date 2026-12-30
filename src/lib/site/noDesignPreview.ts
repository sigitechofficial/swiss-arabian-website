import { notFound } from "next/navigation";

/** A brand without that page design: its /preview/design-N home page is not found. */
export function NoDesignPreviewHome(): never {
  notFound();
}

/** A brand without that page design: its /preview/design-N collection page is not found. */
export function NoDesignPreviewCollection(_props: { slug: string }): never {
  notFound();
}
