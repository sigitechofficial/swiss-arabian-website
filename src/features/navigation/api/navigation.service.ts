import { apiGet } from "@/lib/api/apiClient";
import { storefrontContextQuery } from "@/lib/storefront/context";
import type { NavigationPayload } from "../types/navigation";

/**
 * The market's header, footer and Shop-by menus. `languageCode`: the page's language, given by the
 * server layout (the browser reads it from the page address).
 */
export async function fetchNavigation(zoneCode: string, languageCode?: string): Promise<NavigationPayload> {
  const qs = storefrontContextQuery({ zoneCode, languageCode });
  return apiGet<NavigationPayload>(`/storefront/navigation?${qs}`, {
    skipAuth: true,
  });
}
