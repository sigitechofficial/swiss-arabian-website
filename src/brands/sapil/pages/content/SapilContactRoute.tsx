import { ContactPageView } from "@/features/support/components/ContactPageView";
import type { ContactRouteProps } from "@/features/support/components/ContactRoute";
import { pageDesign } from "@/lib/site/pageDesigns";
import { ContactV2Page } from "../../v2/shop/ContactV2Page";

/**
 * Sapil's /contact (`ContactRouteView`): Website → Page designs → Contact. Design 1 is the shared contact page;
 * Design 2 the v2 page (owner 2026-12-30), from the same customer-care details and page text.
 */
export async function SapilContactRoute({ design, ...props }: ContactRouteProps & { design?: number }) {
  if ((design ?? (await pageDesign("contact"))) === 2) return <ContactV2Page t={props.t} contact={props.contact} bodyHtml={props.bodyHtml} />;
  return <ContactPageView t={props.t} contact={props.contact} bodyHtml={props.bodyHtml} />;
}
