import { pageDesign } from "@/lib/site/pageDesigns";
import { BagV2Page, CheckoutV2Page } from "../../v2/shop/BagCheckoutV2";
import { SapilCartPage } from "./SapilCartPage";
import { SapilCheckoutPage } from "./SapilCheckoutPage";

/** Sapil's bag page (`CartPageView`): Website → Page designs → Bag; Design 2 is the v2 look (owner 2026-12-30). */
export async function SapilCartRoute({ design }: { design?: number } = {}) {
  return (design ?? (await pageDesign("bag"))) === 2 ? <BagV2Page /> : <SapilCartPage />;
}

/** Sapil's checkout (`CheckoutPageView`): Website → Page designs → Checkout; Design 2 is the v2 look. */
export async function SapilCheckoutRoute({ design }: { design?: number } = {}) {
  return (design ?? (await pageDesign("checkout"))) === 2 ? <CheckoutV2Page /> : <SapilCheckoutPage />;
}
