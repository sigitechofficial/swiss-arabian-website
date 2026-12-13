"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { ContentLanguageProvider } from "@/lib/i18n/ContentLanguage";
import { CmsSectionList } from "./CmsSectionList";
import { useContentTokenValues } from "../hooks/useContentTokenValues";
import { LegacyHomeFallback } from "./LegacyHomeFallback";
import { usePublishedHome, type CmsHomeInitial } from "../hooks/usePublishedHome";

export type { CmsHomeInitial };

export function CmsHomePageView({ initial }: { initial?: CmsHomeInitial | null } = {}) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const home = usePublishedHome(initial);
  const tokens = useContentTokenValues();

  if (home.status === "loading") {
    return (
      <div
        className="min-h-[40vh] animate-pulse bg-[var(--cream,#faf6ee)]"
        aria-busy="true"
        aria-label={t("cms.home.loading")}
      />
    );
  }

  // The content service could not be reached: the pre-CMS composition keeps the shop usable.
  if (home.status === "error") return <LegacyHomeFallback />;

  // The market has no published homepage: say so. Never another market's or brand's page
  // (UAE-G462: this used to show Swiss Arabian's pre-CMS home, switched by a build setting).
  if (home.status === "empty") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-xl font-semibold text-[var(--ink,#241f1b)]">
          {t("checkout.pay.comingSoon")}
        </h1>
        <p className="mt-2 text-[var(--ink-2,#5b5148)]">
          {t("cms.home.empty")}
        </p>
      </div>
    );
  }

  const result = home.data;
  return (
    <div
      data-cms-home="published"
      data-zone={result.page?.zoneCode}
      data-locale={result.page?.locale}
    >
      {/* A home served in the CMS fallback language: its own text reads in its own language and
          direction; the shop's labels inside keep the page's (B18-1). */}
      <ContentLanguageProvider contentLocale={result.page?.locale} pageLocale={locale}>
        <CmsSectionList sections={result.sections} logUnknown tokens={tokens} />
      </ContentLanguageProvider>
    </div>
  );
}
