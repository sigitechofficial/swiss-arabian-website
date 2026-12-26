"use client";

import { SizedImage } from "@/components/ui/SizedImage";
import { ReviewBrowser } from "@/features/catalog/components/ReviewBrowser";
import { fetchShopReviews } from "@/features/catalog/api/reviews.service";
import { useReviewList } from "@/features/catalog/hooks/useReviewList";
import { useReviewsCopy } from "@/features/catalog/i18n/reviewsCopy";
import type { StorefrontShopReview, StorefrontShopReviews } from "@/features/catalog/types/pdpReviews";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { titleWords } from "@/lib/i18n/wordCase";
import * as c from "@/styles/pdpReviewsChrome";
import { cartCrumbs, cartCrumbsList, collectionHeadFlush, gridBand, pageHeadSpace, pageTitle } from "@/styles/shopChrome";
import { pageContainer } from "@/styles/siteChrome";

/** Reviews shown at first, and added by "View more": four rows of three. */
const ROWS = 12;
const LIST_ID = "all-reviews";

/** The product a review is about; a product with no page in this market is named, not linked. */
function ReviewedProduct({ product }: { product: StorefrontShopReview["product"] }) {
  if (!product.name) return null;
  const content = (
    <>
      {product.image ? (
        <SizedImage width={96} src={product.image} alt="" className={c.rvAboutImage} loading="lazy" />
      ) : null}
      <span className={c.rvAboutName}>{titleWords(product.name)}</span>
    </>
  );
  return (
    <div className={c.rvAboutFoot}>
      {product.slug ? (
        <LocaleLink className={`${c.rvAbout} ${c.rvAboutLink}`} href={`/products/${product.slug}`}>
          {content}
        </LocaleLink>
      ) : (
        <div className={c.rvAbout}>{content}</div>
      )}
    </div>
  );
}

/** /reviews: every review this market shows, over all its products, each with its product. */
export function ShopReviewsPageView({ reviews }: { reviews: StorefrontShopReviews }) {
  const t = useReviewsCopy();
  const copy = useShopCopy();
  const market = useSelectedCatalogMarket();
  const list = useReviewList((query) => fetchShopReviews(query, market), reviews, {
    firstRow: ROWS,
    nextRow: ROWS,
  });

  return (
    <>
      <section className={collectionHeadFlush} aria-labelledby="reviews-heading">
        <div className={pageContainer}>
          <nav className={cartCrumbs} aria-label={copy("account.breadcrumbNav")}>
            <ol className={cartCrumbsList} role="list">
              <li>
                <LocaleLink href="/">{copy("home")}</LocaleLink>
              </li>
              <li aria-current="page">{t.eyebrow}</li>
            </ol>
          </nav>
          <header className={pageHeadSpace}>
            <h1 className={pageTitle} id="reviews-heading">
              {t.eyebrow}
            </h1>
          </header>
        </div>
      </section>
      <section className={gridBand} id={LIST_ID} aria-labelledby="reviews-heading">
        <div className={pageContainer}>
          {reviews.summary.reviewCount > 0 ? (
            <ReviewBrowser
              list={list}
              summary={reviews.summary}
              display={reviews.display}
              anchor={LIST_ID}
              titleOf={(review) =>
                review.product.name ? t.reviewOf(titleWords(review.product.name)) : t.eyebrow
              }
              about={(review) => <ReviewedProduct product={review.product} />}
            />
          ) : (
            <p className={c.rvEmpty}>{copy("reviews.noneInShop")}</p>
          )}
        </div>
      </section>
    </>
  );
}
