import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { ContentText } from "@/lib/i18n/ContentLanguage";
import { pageContainer } from "@/styles/siteChrome";
import {
  featureCard,
  featureCardBox,
  featureCardCopy,
  featureCardCopyBesidePhoto,
  featureCardImage,
  featureCards,
  featureCardsList,
} from "@/styles/landingChrome";
import { SizedImage } from "@/components/ui/SizedImage";

export type LandingTrustItem = {
  id: string;
  image?: string | null;
  headingLine1: string;
  headingLine2?: string | null;
  text?: string | null;
};

export type LandingFeatureCardsProps = {
  items?: LandingTrustItem[];
};

/**
 * A trust box's title. Every box has the same shape (owner, 2026-12-18; replaces C42's
 * "numbers only" rule, which put "Since / 1974" on two lines but "East meets West" on one):
 * line 1 regular, line 2 bold, each on its own line. A box with one line is one bold title.
 */
export function trustTitleParts(
  line1: string,
  line2?: string | null,
): { label: string; value: string } | { title: string } {
  const first = line1.trim();
  const second = (line2 ?? "").trim();
  if (first && second) return { label: first, value: second };
  return { title: first || second };
}

export function LandingFeatureCards({ items }: LandingFeatureCardsProps = {}) {
  const copy = useShopCopy();
  const cards =
    items?.map((item) => ({
      id: item.id,
      image: item.image ?? "",
      title: [item.headingLine1, item.headingLine2 ?? ""] as [string, string],
      text: item.text ?? "",
    })) ??
    // Only brand claims entered in the CMS. No built-in claims or stock images.
    [];

  if (!cards.length) return null;

  return (
    <section
      className={featureCards}
      aria-label={copy("landing.featureCards.label")}
    >
      <div className={pageContainer}>
        <div className={featureCardsList}>
          {cards.map((card) => (
            <article key={card.id} className={featureCard}>
              <div className={featureCardBox}>
                {/* With a photo the text keeps to its own column, so it never runs under the picture. */}
                <div
                  className={
                    card.image ? featureCardCopyBesidePhoto : featureCardCopy
                  }
                >
                  {/* A label, not a heading (SEO audit); styled via data-feature-title. */}
                  {/* Claims the CMS wrote: their own language in a fallback block (B18-1). */}
                  <div data-feature-title>
                    <ContentText>
                    {(() => {
                      const parts = trustTitleParts(
                        card.title[0],
                        card.title[1],
                      );
                      return "value" in parts ? (
                        <>
                          <span data-feature-line>{parts.label}</span>
                          <strong data-feature-line>{parts.value}</strong>
                        </>
                      ) : (
                        <strong data-feature-line>{parts.title}</strong>
                      );
                    })()}
                    </ContentText>
                  </div>
                  {card.text ? <p><ContentText>{card.text}</ContentText></p> : null}
                </div>
                {card.image ? (
                  <div className={featureCardImage}>
                    <SizedImage width={88} src={card.image} alt="" />
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
