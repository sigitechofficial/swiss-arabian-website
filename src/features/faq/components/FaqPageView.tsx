"use client";

import { FeaturePlaceholder } from "@/components/shared/FeaturePlaceholder";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

/**
 * /faq before the market publishes its FAQ page (admin → Website → pages). The questions, answers
 * and contact details are the market's own content, so none are built in: another market's
 * WhatsApp number, email or delivery times would be wrong here.
 */
export function FaqPageView() {
  const t = useShopCopy();
  return <FeaturePlaceholder title={t("pages.faq.title")} description={t("pages.faq.comingSoon")} action={{ href: "/contact", label: t("contact") }} />;
}
