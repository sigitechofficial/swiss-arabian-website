import { pageContainer } from "@/styles/siteChrome";
import { OfferShop } from "./OfferShop";

/** Swiss Arabian's /offers/[code] page: the offer builder in the site container. */
export function OfferPageView({ code }: { code: string }) {
  return (
    <div className={`${pageContainer} pt-8 pb-16`}>
      <OfferShop code={code} />
    </div>
  );
}
