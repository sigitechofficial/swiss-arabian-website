import { FormCard } from "@/features/website-forms/components/FormCard";
import type { SitePageFormViewProps } from "@/features/site-pages/sitePageRouteBase";
import { sanitizePageHtml } from "@/lib/html/sanitizePageHtml";
import { dropRepeatedTitle } from "@/features/site-pages/contactText/htmlSections";
import { SAPIL_PROSE } from "../../components/content/prose";
import { SapilContentCrumbs } from "../../components/content/SapilContentCrumbs";
import { V2ShopFrame } from "../../v2/shop/V2ShopFrame";
import { cx } from "../../ui";

/** Sapil's text page with a form on it: the title and the page's text over the form, in the v2 look. */
export function SapilFormPage({ page, form, zoneCode, contactDetails }: SitePageFormViewProps) {
  const body = dropRepeatedTitle(sanitizePageHtml(page.bodyHtml, { demoteH1: true }), page.title);
  const contact = contactDetails ? sanitizePageHtml(contactDetails.bodyHtml, { demoteH1: true }) : "";
  return (
    <V2ShopFrame>
      <div className="v2-wrap">
        <SapilContentCrumbs current={page.title} />
      </div>
      <article className="v2-wrap v2-form-page">
        <h1 className="v2-h1">
          <bdi>{page.title}</bdi>
        </h1>
        {[body, contact].map((html, n) =>
          html ? <div key={n} className={cx(SAPIL_PROSE, "v2-form-text")} dangerouslySetInnerHTML={{ __html: html }} /> : null,
        )}
        <div className="sapil-form">
          <FormCard form={form} zoneCode={zoneCode} name={page.title} />
        </div>
      </article>
    </V2ShopFrame>
  );
}
