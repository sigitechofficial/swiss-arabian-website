"use client";

import { MediaImage } from "@/components/ui/MediaImage";
import type { CatalogCollection } from "@/features/catalog/api/catalog.service";
import { stripHtml } from "@/features/catalog/utils/stripHtml";
import { useCollectionsList } from "@/features/collections/hooks/useCollectionsList";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SapilLink } from "../../components/shared/SapilLink";
import { V2ShopFrame } from "./V2ShopFrame";

/**
 * Sapil v2 collections list (Website → Page designs → Collections → Design 2): every collection of the market
 * (the same list and loading as Design 1, `useCollectionsList`) as the landing's staggered square frames.
 */
export function CollectionsV2Page({ initial, title }: { initial?: { zoneCode: string; collections: CatalogCollection[] } | null; title?: string }) {
  const t = useSapilCopy();
  const { collections, loading, loadFailed, retry } = useCollectionsList(initial);
  const heading = title ?? t("shopV2.collectionsTitle");
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <V2ShopFrame>
      <div className="v2-wrap">
        <ol className="v2-crumbs">
          <li>
            <SapilLink href="/">{t("shopV2.home")}</SapilLink>
          </li>
          <li aria-current="page">{heading}</li>
        </ol>
      </div>
      <section className="v2-band v2-ctr v2-cl-head">
        <h1 className="v2-h1 v2-rv">{heading}</h1>
        <p className="v2-sub v2-rv">{t("shopV2.collectionsSub")}</p>
      </section>
      <div className="v2-wrap v2-cl-body">
        {loading ? (
          <div className="v2-cl" aria-busy="true" aria-label={t("common.loading")}>
            {Array.from({ length: 6 }, (_, i) => (
              <span key={i} className="v2-cl-card ghost" />
            ))}
          </div>
        ) : loadFailed ? (
          <div className="v2-state" role="alert">
            <h2 className="v2-ttl">{t("content.collectionsErrorTitle")}</h2>
            <p>{t("common.loadFailed")}</p>
            <button type="button" className="v2-btn" onClick={retry}>
              {t("common.tryAgain")}
            </button>
          </div>
        ) : !collections?.length ? (
          <div className="v2-state">
            <h2 className="v2-ttl">{t("content.collectionsEmptyTitle")}</h2>
            <p>{t("content.collectionsEmptyText")}</p>
          </div>
        ) : (
          <div className="v2-cl">
            {collections.map((c, i) => {
              const name = c.heading || c.name;
              const text = stripHtml(c.description);
              return (
                <SapilLink key={c.slug} href={`/collections/${c.slug}`} className="v2-cl-card v2-rv" style={{ animationDelay: `${Math.min(i, 8) * 70}ms` }}>
                  <span className={c.image ? "ci" : "ci noimg"}>
                    {c.image ? (
                      <MediaImage src={c.image} alt={c.imageAlt || name} fill sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 33vw" priority={i < 3} />
                    ) : (
                      <span className="cn" aria-hidden="true">{name}</span>
                    )}
                  </span>
                  <span className="cm">
                    <span className="cx">{pad(i + 1)}</span>
                    <span className="ct">{name}</span>
                    <span className="ca" aria-hidden="true">
                      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
                    </span>
                  </span>
                  {text ? <span className="cd">{text}</span> : null}
                </SapilLink>
              );
            })}
          </div>
        )}
      </div>
    </V2ShopFrame>
  );
}
