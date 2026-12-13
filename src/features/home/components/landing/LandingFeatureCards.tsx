import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { ContentText } from "@/lib/i18n/ContentLanguage";
import { pageContainer } from "@/styles/siteChrome";
import {
  featureCard,
  featureCardBox,
  featureCardCopy,
  featureCardImage,
  featureCards,
  featureCardsList,
} from "@/styles/landingChrome";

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
 * A trust box's title (C42). "Since / 1974" is a label and a value: two lines, the value bold.
 * Anything else ("East" + "meets West") is one title in one weight, on one line where it fits.
 */
export function trustTitleParts(
  line1: string,
  line2?: string | null,
): { label: string; value: string } | { title: string } {
  const first = line1.trim();
  const second = (line2 ?? "").trim();
  if (second && /^[\d.,+%]/.test(second))
    return { label: first, value: second };
  return { title: [first, second].filter(Boolean).join(" ") };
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
                <div className={featureCardCopy}>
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
                          {parts.label} <br />
                          <strong>{parts.value}</strong>
                        </>
                      ) : (
                        <strong>{parts.title}</strong>
                      );
                    })()}
                    </ContentText>
                  </div>
                  {card.text ? <p><ContentText>{card.text}</ContentText></p> : null}
                </div>
                {card.image ? (
                  <div className={featureCardImage}>
                    <img src={card.image} alt="" loading="lazy" />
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
