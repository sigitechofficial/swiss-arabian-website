import { notFound } from "next/navigation";

/** A brand without that page design: its /preview/design-N home page is not found. */
export function NoDesignPreviewHome(): never {
  notFound();
}

/** A brand without that page design: its /preview/design-N collection page is not found. */
export function NoDesignPreviewCollection(_props: { slug: string }): never {
  notFound();
}

/** The shop pages a brand may preview in another design (/preview/design-N/…). */
export type DesignPreviewShopPage = "collections" | "products" | "product" | "bag" | "checkout" | "contact" | "account" | "policy";

/** A brand without those page designs: its /preview/design-N shop pages are not found. */
export function NoDesignPreviewPage(_props: { page: DesignPreviewShopPage; slug?: string }): never {
  notFound();
}
