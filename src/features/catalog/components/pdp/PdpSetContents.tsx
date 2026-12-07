"use client";

import { useState } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import { formatMoney } from "@/lib/format/money";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { bottle } from "@/styles/landingChrome";
import { pageContainer } from "@/styles/siteChrome";
import {
  compositionEm,
  compositionEyebrow,
  compositionTitle,
  setContents,
  setList,
  setNote,
  setPiece,
  setPieceMeta,
  setPieceName,
  setPieceThumb,
  setSaving,
  setValue,
} from "@/styles/pdpChrome";
import type { ProductSet, ProductSetPiece } from "../../types/pdpBundles";

function PieceThumb({ piece }: { piece: ProductSetPiece & { product: NonNullable<ProductSetPiece["product"]> } }) {
  const [failed, setFailed] = useState(false);
  const src = piece.product.imageUrl;
  return src && !failed ? (
    <MediaImage src={src} alt="" width={144} height={144} loading="lazy" onError={() => setFailed(true)} />
  ) : (
    <span className={bottle} aria-hidden="true" />
  );
}

/**
 * What a pre-packed set contains in this market, and what it saves against buying the pieces
 * separately. The saving is shown only when the backend computed one (every piece shown, sellable
 * and priced here); pieces the market does not show are counted, never named.
 */
export function PdpSetContents({ set }: { set: ProductSet }) {
  const t = useShopCopy();
  const shown = set.pieces.filter(
    (piece): piece is ProductSetPiece & { product: NonNullable<ProductSetPiece["product"]> } => piece.product !== null,
  );
  const notShown = set.pieces.length - shown.length;
  if (!shown.length) return null;

  return (
    <section className={setContents} aria-labelledby="set-contents-heading">
      <div className={pageContainer}>
        <p className={compositionEyebrow}>{t("pdp.set.eyebrow")}</p>
        <h2 id="set-contents-heading" className={compositionTitle}>
          <TextWithLinks
            text={t("pdp.set.title", linkSlots(["em"]))}
            links={{ em: <em className={compositionEm}>{t("pdp.set.titleEm")}</em> }}
          />
        </h2>
        <ul className={setList} role="list">
          {shown.map((piece) => {
            const href = piece.product.slug ? `/products/${piece.product.slug}` : null;
            const price = piece.unitPrice != null ? formatMoney(piece.unitPrice, set.currency) : "";
            return (
              <li key={piece.variantId} className={setPiece}>
                {href ? (
                  <LocaleLink href={href} className={setPieceThumb} tabIndex={-1} aria-hidden="true">
                    <PieceThumb piece={piece} />
                  </LocaleLink>
                ) : (
                  <span className={setPieceThumb}>
                    <PieceThumb piece={piece} />
                  </span>
                )}
                <div className="min-w-0">
                  {href ? (
                    <LocaleLink href={href} className={setPieceName}>
                      {piece.product.name}
                    </LocaleLink>
                  ) : (
                    <span className={setPieceName}>{piece.product.name}</span>
                  )}
                  <p className={setPieceMeta}>
                    {price
                      ? t("pdp.set.quantityAndPrice", { quantity: piece.quantity, price })
                      : t("pdp.set.quantity", { quantity: piece.quantity })}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
        {notShown > 0 ? <p className={setNote}>{t("pdp.set.notShown", { count: notShown })}</p> : null}
        {set.valueStatus === "SAVING" && set.componentsTotal != null && set.saving != null ? (
          <p className={setValue}>
            <span>{t("pdp.set.worth", { total: formatMoney(set.componentsTotal, set.currency) })}</span>
            <span className={setSaving}>
              {set.savingPercent != null && set.savingPercent > 0
                ? t("pdp.set.savingPercent", {
                    saving: formatMoney(set.saving, set.currency),
                    percent: set.savingPercent,
                  })
                : t("pdp.set.saving", { saving: formatMoney(set.saving, set.currency) })}
            </span>
          </p>
        ) : null}
      </div>
    </section>
  );
}
