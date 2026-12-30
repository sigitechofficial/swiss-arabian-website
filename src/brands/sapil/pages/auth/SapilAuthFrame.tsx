import type { ReactNode } from "react";
import { getBrand, localized } from "@/lib/brand";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { currentSiteHost } from "@/lib/site/currentSite";
import { SapilRoot } from "../../ui/SapilRoot";
import { SapilCopyProvider } from "../../i18n/SapilCopy";
import { sapilTranslator } from "../../i18n/server";
import { FormCardOpenLayout } from "../../components/account/FormCard";
import { SapilAuthSlides } from "./SapilAuthSlides";

/**
 * The auth routes render without the storefront shell, so Sapil's sign-in
 * pages bring their own frame, laid out like Swiss Arabian's: a Sapil photo
 * slideshow on the start half (desktop), and the logo, heading and form
 * centred on the other half. Phones show just the form.
 */
export async function SapilAuthFrame({ children }: { children: ReactNode }) {
  const { locale, messages, t } = await sapilTranslator();
  const brand = getBrand(await currentSiteHost());
  const homeLabel = t("account.authHomeLink");
  return (
    <SapilRoot data-sapil-auth="" className="flex min-h-dvh bg-sapil-white text-sapil-ink">
      <SapilCopyProvider messages={messages}>
        <SapilAuthSlides logoSrc={brand.logo.src} homeLabel={homeLabel} />
        <main
          id="main"
          className="flex min-h-dvh w-1/2 flex-col items-center justify-center overflow-y-auto px-20 py-10 max-1280:px-14 max-900:w-full max-900:px-12 max-600:px-5 max-600:py-8"
        >
          <div className="w-full max-w-[28rem] max-600:max-w-[26rem]">
            {/* The photo half carries the logo on desktop; the form shows it only where that half is hidden. */}
            <div className="hidden justify-center max-900:flex">
              <LocaleLink href="/" aria-label={homeLabel} className="block">
                {/* eslint-disable-next-line @next/next/no-img-element -- small brand logo from /public */}
                <img
                  src={brand.logo.src}
                  alt={localized(brand.logo.alt, locale)}
                  width={brand.logo.width}
                  height={brand.logo.height}
                  className="h-12 w-auto"
                />
              </LocaleLink>
            </div>
            <div className="mt-0 max-900:mt-7">
              <FormCardOpenLayout>{children}</FormCardOpenLayout>
            </div>
          </div>
        </main>
      </SapilCopyProvider>
    </SapilRoot>
  );
}
