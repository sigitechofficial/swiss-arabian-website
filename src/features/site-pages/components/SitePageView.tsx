import { sanitizePageHtml, withoutRepeatedTitle } from "@/lib/html/sanitizePageHtml";
import type { SitePage } from "../api/sitePages.service";
import type { ShopLocale } from "@/lib/i18n/locales";
import { surfaceCard, surfaceCardPad } from "@/styles/shopChrome";
import { foldBodyClass } from "../design2/D2PolicyFolds";

/**
 * A text page or policy. The body is the market's HTML, cleaned before it is
 * shown. A contact page without text of its own also shows the market's contact
 * details (the "contact information" policy), because the old store's form is not
 * carried over. A policy has the Design 2 policies' small type, tight spacing and weights: nothing
 * heavier than medium, the bold in its own text included (owner, 2026-12-31: all policy pages).
 */
export function SitePageView({
  page,
  contactDetails,
  locale: _locale,
  contactDetailsLabel,
  isPolicy = page.kind === "POLICY",
}: {
  page: SitePage;
  contactDetails?: SitePage | null;
  locale: ShopLocale;
  /** Heading of the contact details block, in the page's language: pass it with `contactDetails`. */
  contactDetailsLabel?: string;
  /** A legal text: its body sits in the shop's content card. */
  isPolicy?: boolean;
}) {
  // The page title below is the page's one H1; a body that opens with the same title again
  // (imported pages often do) does not show it twice.
  const body = withoutRepeatedTitle(sanitizePageHtml(page.bodyHtml, { demoteH1: true }), page.title);
  const contact = contactDetails
    ? sanitizePageHtml(contactDetails.bodyHtml, { demoteH1: true })
    : "";
  return (
    <article className={`mx-auto w-full max-w-3xl px-4 ${isPolicy ? "medium-only py-7 md:py-9" : "py-12 sm:py-16"}`}>
      <h1
        className={`capitalize text-[var(--ink,#241f1b)] ${isPolicy ? "text-title leading-7 font-light md:text-title-lg md:leading-8" : "text-[clamp(1.75rem,4vw,2.5rem)] font-normal leading-tight"}`}
      >
        {page.title}
      </h1>
      {body ? (
        <div
          // A policy (terms, privacy, refunds…) sits in the shop's content card, as the return
          // terms do; a plain page (our story, contact) keeps the page's own open layout.
          className={isPolicy ? `${foldBodyClass} mt-4 text-label! leading-5.5! ${surfaceCard} ${surfaceCardPad}` : "site-page-body mt-8"}
          dangerouslySetInnerHTML={{ __html: body }}
        />
      ) : null}
      {contact ? (
        <section
          className={isPolicy ? `mt-4 ${surfaceCard} ${surfaceCardPad}` : "mt-10 rounded-lg border border-black/10 p-6"}
          aria-labelledby="contact-details"
        >
          <h2
            id="contact-details"
            className={`text-[var(--ink,#241f1b)] ${isPolicy ? "text-body-sm font-medium" : "text-lg font-semibold"}`}
          >
            {contactDetailsLabel}
          </h2>
          <div
            className={isPolicy ? `${foldBodyClass} mt-2 text-label! leading-5.5!` : "site-page-body mt-4"}
            dangerouslySetInnerHTML={{ __html: contact }}
          />
        </section>
      ) : null}
    </article>
  );
}
