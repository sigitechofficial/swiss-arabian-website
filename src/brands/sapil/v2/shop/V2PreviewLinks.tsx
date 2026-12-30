"use client";

import { appEnv } from "@/lib/config/runtime";
import { designPreviewAllowed } from "@/lib/site/pageDesigns.core";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SapilLink } from "../../components/shared/SapilLink";
import { SOCIETY_COLLECTION_SLUG, SOCIETY_PRODUCTS } from "../collection/societyData";

/**
 * The team's links to the v2 pages (Design 2) before a market switches them on: this computer and the dev site
 * only; those preview pages are not found everywhere else. In the Design 1 footer and the v2 footer.
 */
export function V2PreviewLinks({ className, linkClassName }: { className?: string; linkClassName?: string }) {
  const t = useSapilCopy();
  if (!designPreviewAllowed(appEnv())) return null;
  const links = [
    { href: "/preview/design-2", label: t("shell.previewHome") },
    { href: `/preview/design-2/collections/${SOCIETY_COLLECTION_SLUG}`, label: t("shell.previewScentSociety") },
    { href: "/preview/design-2/collections", label: t("shell.previewCollections") },
    { href: "/preview/design-2/products", label: t("shell.previewProducts") },
    { href: `/preview/design-2/products/${SOCIETY_PRODUCTS[0].slug}`, label: t("shell.previewProduct") },
    { href: "/preview/design-2/cart", label: t("shell.previewBag") },
    { href: "/preview/design-2/checkout", label: t("shell.previewCheckout") },
    { href: "/preview/design-2/contact", label: t("shell.previewContact") },
    { href: "/preview/design-2/account", label: t("shell.previewAccount") },
    { href: "/preview/design-2/policies/refund-policy", label: t("shell.previewPolicy") },
  ];
  return (
    <nav aria-label={t("shell.designPreviews")} className={className}>
      <span>{t("shell.designPreviews")}:</span>
      {links.map((l) => (
        <SapilLink key={l.href} href={l.href} className={linkClassName}>
          {l.label}
        </SapilLink>
      ))}
    </nav>
  );
}
