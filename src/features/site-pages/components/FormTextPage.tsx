import { FormCard } from "@/features/website-forms/components/FormCard";
import { sanitizePageHtml, withoutRepeatedTitle } from "@/lib/html/sanitizePageHtml";
import { fpPage, fpTitle } from "@/styles/formPageChrome";
import type { SitePageFormViewProps } from "../sitePageRouteBase";
import { foldBodyClass } from "../design2/D2PolicyFolds";

/**
 * A text page with a form on it (admin → Website → Pages → "Form on this page"): the title and the page's
 * text beside the form's card on laptops, above it on smaller screens. The look of "Join our team".
 */
export function FormTextPage({ page, form, zoneCode, contactDetails, contactDetailsLabel }: SitePageFormViewProps) {
  const body = withoutRepeatedTitle(sanitizePageHtml(page.bodyHtml, { demoteH1: true }), page.title);
  const contact = contactDetails ? sanitizePageHtml(contactDetails.bodyHtml, { demoteH1: true }) : "";
  const text = `${foldBodyClass} text-body-sm! leading-5.5!`;
  return (
    <article className={`medium-only ${fpPage} pt-7 md:pt-9`}>
      <div className="d2-gutter grid grid-cols-1 items-start gap-x-8 gap-y-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <header className="grid min-w-0 gap-3">
          <h1 className={fpTitle}>
            <bdi>{page.title}</bdi>
          </h1>
          {body ? <div className={text} dangerouslySetInnerHTML={{ __html: body }} /> : null}
          {contact ? (
            <section aria-labelledby="contact-details" className="mt-2 grid gap-1">
              <h2 id="contact-details" className="text-body-sm font-medium">
                {contactDetailsLabel}
              </h2>
              <div className={text} dangerouslySetInnerHTML={{ __html: contact }} />
            </section>
          ) : null}
        </header>
        <FormCard form={form} zoneCode={zoneCode} name={page.title} />
      </div>
    </article>
  );
}
