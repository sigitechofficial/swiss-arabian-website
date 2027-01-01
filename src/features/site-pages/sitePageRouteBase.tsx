import { serverLocaleConfig } from "@/lib/i18n/serverLocaleConfig";
import { stripHtml } from "@/features/catalog/utils/stripHtml";
import type { ComponentType } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { permanentPageRedirect, temporaryPageRedirect } from "@/lib/i18n/pageRedirect";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { applySeoOverrides, loadPublishedPageSeo } from "@/lib/seo/pageSeo";
import { catalogMetadata } from "@/lib/seo/catalogPage";
import { sitePageServedLanguages } from "@/lib/seo/servedLanguages";
import { withLocalePrefix } from "@/lib/i18n/localePath";
import { isPublishedIn, showInDefaultLanguage } from "@/lib/i18n/defaultLanguageSwitch";
import type { ShopLocale } from "@/lib/i18n/locales";
import {
  breadcrumbJsonLd,
  CatalogJsonLd,
} from "@/features/catalog/components/CatalogJsonLd";
import { getTranslator } from "@/lib/i18n/messages";
import {
  fetchMarketPolicies,
  fetchSitePagePreview,
  fetchSitePages,
  type MarketPolicies,
  type SitePage,
  type SitePageKind,
  type SitePagePreview,
  type SitePagePreviewParams,
} from "./api/sitePages.service";
import { loadD2PolicyData } from "./design2/loadD2PolicyData";
import { D2PolicyPage, policyPageKey } from "./design2/D2PolicyPage";
import { loadD2Page } from "./design2/loadD2Page";
import { pageDesign } from "@/lib/site/pageDesigns";
import { fixedPathForPage, isCatalogueHandle, isContactHandle } from "./utils/pickMarketPage";
import { D2SitePage } from "./design2/D2SitePage";
import { D2SectionList } from "./design2/D2Sections";
import { OneCardFormPage } from "./design2/formPages/OneCardFormPage";
import { sectionsBesideForm } from "./design2/formPages/sectionsBesideForm";
import { serverContentTokenValues } from "@/features/cms/utils/serverContentTokens";
import { fetchFilledSitePage, withContentTokens } from "./api/sitePageContent";
import { fetchWebsiteForm } from "@/features/website-forms/api/websiteForm.service";
import type { WebsiteForm } from "@/features/website-forms/types";

/**
 * Shared by /pages/[handle] and /policies/[handle] for every brand: loading,
 * the fixed-address redirect, metadata, breadcrumbs. The brand supplies the
 * view (`SitePageView`) and the admin preview notice (see `SitePageRoute` in
 * each brand's `brand-ui.ts`).
 */

export type SitePageViewProps = {
  page: SitePage;
  contactDetails?: SitePage | null;
  locale: ShopLocale;
  contactDetailsLabel: string;
  /**
   * A legal text (terms, privacy, refunds…): a policy, or a page the market names as one of its
   * policies (imported shops keep e.g. /pages/privacy-policy as a page with a policy type).
   */
  isPolicy?: boolean;
};

/**
 * What a brand's own Design 2 policy view gets (Sapil, owner 2026-12-24: its v2 policy pages with
 * their words in the design itself, no admin sections). Shown when Design 2 is chosen for the page
 * under Website → Page designs; Design 1 stays the default.
 */
export type D2PolicyViewProps = {
  page: SitePage;
  /** EXCHANGE, REFUND, SHIPPING, TERMS or PRIVACY. */
  policyType: string;
  /** The market's policy addresses by type, for links between the pages. */
  policyPaths: MarketPolicies;
  locale: ShopLocale;
};

/** What a brand's view of a page with a form gets (the form staff chose on the page, while it is on). */
export type SitePageFormViewProps = SitePageViewProps & { form: WebsiteForm; zoneCode: string };

/** The saved version an admin preview link shows. */
export type SitePagePreviewInfo = SitePagePreview["preview"];

export type SitePageRouteProps = {
  kind: SitePageKind;
  handle: string;
  previewParams?: SitePagePreviewParams | null;
  /** The team's /preview/design-N pages: this design whatever the market chose (a brand's own Design 2 view). */
  design?: number;
  /** The fixed address this page is being shown at (/join-our-team): it stays there instead of going to it. */
  address?: string;
};

async function load(
  kind: SitePageKind,
  handle: string,
  preview?: SitePagePreviewParams | null,
  address?: string,
) {
  const { locale, zoneCode } = await resolveRequestCatalogMarket();
  const localeConfig = await serverLocaleConfig();
  if (preview) {
    // A saved version from an admin preview link: its own text, never indexed.
    const saved = await fetchSitePagePreview(preview, locale);
    // Shown as shoppers will see it: tokens filled from the market (B13-4).
    const page = saved ? withContentTokens(saved, await serverContentTokenValues(locale, zoneCode)) : saved;
    return { locale, zoneCode, page, preview: page?.preview ?? null };
  }
  if (kind === "PAGE" && zoneCode && !address) {
    // The market's FAQ / story / store page has one address: /faq, /our-story, /stores.
    const pages = await fetchSitePages(zoneCode).catch(() => []);
    const fixedPath = fixedPathForPage(pages, handle);
    if (fixedPath) await permanentPageRedirect(fixedPath, locale, localeConfig);
  }
  const page = await fetchFilledSitePage(kind, handle, locale, zoneCode);
  // A contact page this market does not publish (old links, other markets' menus): the market's
  // contact address, which always exists (UAE-G832). Temporary: publishing the page changes it.
  if (!page && kind === "PAGE" && isContactHandle(handle)) await temporaryPageRedirect("/contact", locale, localeConfig);
  // Not published in this language (the backend answers with another language's version):
  // the page in the market's default language, at its own address.
  if (page && !isPublishedIn(page.locale, locale)) await showInDefaultLanguage(address ?? page.path, locale, localeConfig);
  return { locale, zoneCode, page, preview: null };
}

export async function sitePageMetadata(
  kind: SitePageKind,
  handle: string,
  previewParams?: SitePagePreviewParams | null,
): Promise<Metadata> {
  const { locale, page, preview } = await load(kind, handle, previewParams);
  const localeConfig = await serverLocaleConfig();
  if (!page) notFound();
  if (preview) {
    return {
      title: (await getTranslator(locale))("sitePage.previewTitle", { title: page.title }),
      robots: { index: false, follow: false },
    };
  }
  // SEO Management (a page for this address) wins over the page's own SEO.
  const { seo } = await loadPublishedPageSeo(page.path);
  return applySeoOverrides(
    await catalogMetadata({
      locale,
      path: withLocalePrefix(page.path, locale, localeConfig),
      title: seo?.title || page.seoTitle || page.title,
      description: seo?.description || page.seoDescription || undefined,
      image: seo?.ogImage || null,
      // hreflang names only the languages the page is published in (UAE-G179).
      servedLanguages: sitePageServedLanguages(page.path),
    }),
    seo,
  );
}

/** Renders a text page / policy with the brand's view and preview notice. */
export async function SitePageRouteBase({
  kind,
  handle,
  previewParams,
  View,
  FormView,
  PreviewNotice,
  D2PolicyView,
  design,
  address,
}: SitePageRouteProps & {
  View: ComponentType<SitePageViewProps>;
  FormView: ComponentType<SitePageFormViewProps>;
  PreviewNotice: ComponentType<{ preview: SitePagePreviewInfo }>;
  /** The brand's own Design 2 policy view (Sapil); Swiss Arabian's `D2PolicyPage` when left out. */
  D2PolicyView?: ComponentType<D2PolicyViewProps>;
}) {
  const { locale, zoneCode, page, preview } = await load(
    kind,
    handle,
    previewParams,
    address,
  );
  const localeConfig = await serverLocaleConfig();
  if (!page) notFound();
  // A contact page whose Shopify content was only the form (not carried over) shows the
  // market's contact details; one with its own text already gives them (UAE-G185:
  // shown twice before).
  const contactDetails =
    page.templateSuffix?.includes("contact") && !stripHtml(page.bodyHtml)
      ? await fetchFilledSitePage(
          "POLICY",
          "contact-information",
          locale,
          zoneCode,
        ).catch(() => null)
      : null;
  // The market's policies by type (which address is its refund policy, its terms…).
  const marketPolicies: MarketPolicies = zoneCode ? await fetchMarketPolicies(zoneCode).catch(() => ({})) : {};
  const isPolicy = kind === "POLICY" || Object.values(marketPolicies).includes(page.path);
  const policyType = (Object.entries(marketPolicies) as Array<[string, string]>).find(([, path]) => path === page.path)?.[0];
  // Website → Page designs: a policy in Design 2 when chosen and published (never for a preview
  // of a saved version, which shows the text as Design 1 does).
  const designKey = !preview && isPolicy ? policyPageKey(policyType) : null;
  // A brand with its own Design 2 view needs only the choice; Swiss Arabian's reads its sections.
  const brandDesign2 = Boolean(D2PolicyView && designKey && (design ?? (await pageDesign(designKey))) === 2);
  const design2 = designKey && !brandDesign2 ? await loadD2Page(designKey, locale, zoneCode) : null;
  // The product catalogue page in Design 2; its download button opens the file its own text links.
  const catalogue =
    !preview && !isPolicy && isCatalogueHandle(handle) ? await loadD2Page("product-catalogue", locale, zoneCode) : null;
  const catalogueHero = catalogue?.find((section) => section.type === "PAGE_HERO");
  const catalogueFile = catalogue ? /href="(https:\/\/[^"]+\.pdf[^"]*)"/i.exec(page.bodyHtml)?.[1] ?? null : null;
  // Off: the page shows its text only. A failed read fails the page (it is stored), as "Join our team" does.
  const form = page.formKey && zoneCode && !isPolicy ? await fetchWebsiteForm(page.formKey, zoneCode, locale) : null;
  const besideForm = catalogue && form ? sectionsBesideForm(catalogue) : [];
  const t = await getTranslator(locale);
  const policyData = design2 && zoneCode ? await loadD2PolicyData({ zoneCode, locale, t, path: page.path, marketPolicies }) : null;
  return (
    <>
      {preview ? <PreviewNotice preview={preview} /> : null}
      <CatalogJsonLd
        data={breadcrumbJsonLd([
          {
            name: (await getTranslator(locale))("home"),
            url: withLocalePrefix("/", locale, localeConfig),
          },
          { name: page.title, url: withLocalePrefix(address ?? page.path, locale, localeConfig) },
        ])}
      />
      {catalogue && form && zoneCode && catalogueHero?.type === "PAGE_HERO" ? (
        // The form gives the file after sending: the button that opens it at once is not shown beside it.
        <OneCardFormPage
          form={form}
          zoneCode={zoneCode}
          hero={{ ...catalogueHero.config, title: catalogueHero.config.title || page.title }}
          others={besideForm.length ? <D2SectionList sections={besideForm} t={t} whatsappUrl={null} /> : null}
        />
      ) : catalogue ? (
        <D2SitePage t={t} sections={catalogue} fallbackTitle={page.title} primaryHref={catalogueFile} />
      ) : brandDesign2 && D2PolicyView && policyType ? (
        <D2PolicyView page={page} policyType={policyType} policyPaths={marketPolicies} locale={locale} />
      ) : design2 ? (
        <D2PolicyPage
          t={t}
          sections={design2}
          page={page}
          contactDetails={contactDetails}
          contactDetailsLabel={t("sitePage.contactDetails")}
          rules={policyData?.rules ?? []}
          delivery={policyData?.delivery ?? null}
          otherPolicies={policyData?.otherPolicies ?? []}
          whatsappUrl={policyData?.whatsappUrl ?? null}
          locale={locale}
        />
      ) : form && zoneCode ? (
        <FormView
          page={page}
          form={form}
          zoneCode={zoneCode}
          contactDetails={contactDetails}
          locale={locale}
          contactDetailsLabel={t("sitePage.contactDetails")}
        />
      ) : (
        <View
          page={page}
          contactDetails={contactDetails}
          locale={locale}
          isPolicy={isPolicy}
          contactDetailsLabel={t("sitePage.contactDetails")}
        />
      )}
    </>
  );
}
