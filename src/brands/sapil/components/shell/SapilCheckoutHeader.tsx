"use client";

import { MediaImage } from "@/components/ui/MediaImage";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Wrap } from "../../ui";
import { SapilLink } from "../shared/SapilLink";
import { PrevIcon } from "../shared/icons";
import type { SapilLogo } from "./SapilHeader";

/**
 * Sapil's checkout header (C118): back to the bag and the logo. The shop header (top bar, menu,
 * search, account, "Shop by" row) took a phone's first 170 px and led shoppers out of checkout.
 * The steps stay in the page head (CheckoutTop); "Secure checkout" stays with the order summary.
 */
export function SapilCheckoutHeader({ logo }: { logo: SapilLogo }) {
  const t = useSapilCopy();
  return (
    <header data-sapil-header="checkout" className="sticky top-0 z-[40] bg-sapil-white border-b border-sapil-line">
      <Wrap className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-[12px] h-[68px] max-900:h-[56px]">
        <SapilLink
          href="/cart"
          aria-label={t("checkout.backToBag")}
          className="inline-flex items-center gap-[6px] justify-self-start min-h-[44px] whitespace-nowrap text-[14px] font-[500] text-sapil-ink-2 [transition:color_.18s] hover:text-sapil-accent"
        >
          <PrevIcon className="w-[18px] h-[18px] shrink-0 text-sapil-accent rtl:-scale-x-100" aria-hidden="true" />
          {/* Phones: the short "Bag" so the label stays on one line in Arabic too. */}
          <span className="max-900:hidden">{t("checkout.backToBag")}</span>
          <span className="hidden max-900:inline">{t("checkout.crumbBag")}</span>
        </SapilLink>
        <SapilLink href="/" aria-label={t("shell.home")}>
          <MediaImage
            src={logo.src}
            alt={logo.alt}
            width={logo.width}
            height={logo.height}
            preload
            className="h-[30px] w-auto max-900:h-[26px]"
          />
        </SapilLink>
        <span aria-hidden="true" />
      </Wrap>
    </header>
  );
}
