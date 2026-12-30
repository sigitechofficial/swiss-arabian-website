"use client";

import { usePathname } from "next/navigation";
import { offerButtonLabel, offerLeadsHere } from "@/features/promotions/types/offerDestination";
import type { DiscoveryOffer } from "@/features/promotions/types/discovery";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { SapilLocaleLink } from "../product/SapilLocaleLink";
import { SizedImage } from "@/components/ui/SizedImage";

type TileOffer = DiscoveryOffer & { image?: { url: string; alt?: string | null } | null };

/**
 * An offer in the Sapil collection grid (QA-103, the owner: a designed card, not a flat box): the
 * slot and corners of a product card, the offer's picture (or the Sapil blue with a soft pattern), one
 * big benefit, the rule in one line, "Applied automatically in your bag" and a solid "Shop the offer"
 * button. The same data and words as Swiss Arabian's PromotionCampaignTile (the server's, in the
 * shopper's language), drawn in Sapil's design. On phones it spans both columns.
 */
export function SapilOfferTile({ offer }: { offer: TileOffer }) {
  const t = useShopCopy();
  const benefit = offer.percentOff ? t("promotions.applied.percentOff", { percent: offer.percentOff }) : offer.badge || offer.benefitSummary;
  const rule = offer.qualificationSummary || offer.lines[0] || offer.shortMessage;
  const automatic = offer.activationType?.toUpperCase() === "AUTOMATIC";
  // In the collection its button opens, the tile is the offer's note, not a link to this page.
  const href = offerLeadsHere(offer.destination, usePathname()) ? null : offer.destination.path;
  const body = (
    <>
      {offer.image?.url ? (
        <>
          <SizedImage width={640} sizes="(max-width: 767px) 100vw, 50vw" src={offer.image.url} alt={offer.image.alt ?? ""} className="absolute inset-0 size-full object-cover" loading="lazy" />
          <span className="absolute inset-0 bg-[linear-gradient(to_top,rgba(22,20,15,.8),rgba(22,20,15,.25)_55%,transparent)]" aria-hidden="true" />
        </>
      ) : (
        <span
          className="absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(255,255,255,.14)_0_1px,transparent_1.5px)] bg-[length:14px_14px]"
          aria-hidden="true"
        />
      )}
      <span className="relative flex h-full flex-col justify-end gap-[8px] p-[22px] text-sapil-white max-749:p-[18px]">
        {offer.publicTitle ? <span className="line-clamp-2 text-[13px] font-[500] opacity-90">{offer.publicTitle}</span> : null}
        <strong className="font-sapil-display font-[400] text-[clamp(27px,3.2vw,38px)] leading-[1]">
          <bdi>{benefit}</bdi>
        </strong>
        {rule ? <span className="line-clamp-2 text-[14px] leading-[1.4]">{rule}</span> : null}
        {automatic ? <span className="text-[13px] opacity-85">{t("promotions.tile.applied")}</span> : null}
        {href ? (
          <span className="mt-[6px] inline-flex h-[44px] w-fit items-center rounded-full bg-sapil-white px-[20px] text-[14px] font-[500] text-sapil-accent">
            {offerButtonLabel(offer.destination, offer.details.ctaLabel, t)}
          </span>
        ) : null}
      </span>
    </>
  );
  const card =
    "relative flex h-full min-h-[22rem] w-full overflow-hidden rounded-[18px] bg-[linear-gradient(160deg,var(--sapil-accent),var(--sapil-accent-2))] max-749:min-h-0 max-749:aspect-[1/1.1] max-749:rounded-[16px]";
  return href ? (
    <SapilLocaleLink href={href} className={card}>
      {body}
    </SapilLocaleLink>
  ) : (
    <article className={card}>{body}</article>
  );
}

/** First tile after four products, the next after eight; a short list keeps them at the end (as SA's grid). */
export function offerTileAt(slot: number, productCount: number): number {
  return Math.min((slot + 1) * 4, productCount);
}
