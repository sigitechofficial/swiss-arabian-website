"use client";

import { usePublishedHome, type CmsHomeInitial } from "@/features/cms/hooks/usePublishedHome";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { ContentLanguageProvider } from "@/lib/i18n/ContentLanguage";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Button, Wrap } from "../../ui";
import { SapilHomeSections } from "../../components/home/SapilHomeSections";
import { SapilLink } from "../../components/shared/SapilLink";
import { useScrollToLocationHash } from "../../components/shared/useScrollToLocationHash";
import { SapilStatePanel } from "../../components/states/SapilStatePanel";

function HomeSkeleton() {
  const t = useSapilCopy();
  return (
    <div aria-busy="true" aria-label={t("common.loading")}>
      <div className="min-h-[clamp(620px,calc(100svh-112px),880px)] bg-sapil-p-sand animate-pulse max-900:min-h-[60vh]" />
      <Wrap className="py-[64px] grid grid-cols-4 gap-[24px] max-900:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <span key={i} className="aspect-[1/1.5] rounded-[18px] bg-sapil-p-peach animate-pulse" />
        ))}
      </Wrap>
    </div>
  );
}

/** Sapil's `HomePageView`: the market's published CMS homepage, drawn in v9. */
export function SapilHomePage({ initial }: { initial?: CmsHomeInitial | null }) {
  const t = useSapilCopy();
  const locale = useShopLocale();
  const home = usePublishedHome(initial);
  // "Shop by" chips such as "/#mood" open the home page at a section.
  useScrollToLocationHash(home.status === "ready");

  if (home.status === "loading") return <HomeSkeleton />;
  if (home.status === "error") {
    return (
      <SapilStatePanel
        as="h2"
        eyebrow={t("home.errorEyebrow")}
        title={t("home.errorTitle")}
        accent={t("home.errorAccent")}
        lead={t("common.loadFailed")}
        actions={
          <Button onClick={() => window.location.reload()}>{t("common.tryAgain")}</Button>
        }
      />
    );
  }
  if (home.status === "empty") {
    return (
      <SapilStatePanel
        as="h2"
        eyebrow={t("home.emptyEyebrow")}
        title={t("home.emptyTitle")}
        accent={t("home.emptyAccent")}
        lead={t("home.emptyLead")}
        actions={
          <Button href="/products" LinkComponent={SapilLink}>
            {t("home.emptyCta")}
          </Button>
        }
      />
    );
  }
  return (
    <div
      data-cms-home="published"
      data-zone={home.data.page?.zoneCode}
      data-locale={home.data.page?.locale}
    >
      {/* A home served in the CMS fallback language: its own text reads in its own language and
          direction; the shop's labels inside keep the page's (B18-1). */}
      <ContentLanguageProvider contentLocale={home.data.page?.locale} pageLocale={locale}>
        <SapilHomeSections sections={home.data.sections} />
      </ContentLanguageProvider>
    </div>
  );
}
