import { useQuery } from "@tanstack/react-query";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { fetchWebsiteForm } from "../api/websiteForm.service";

/** A form named by a page section or a message, in this market and language. `form` null: staff have it off. */
export function useFormByKey(formKey: string) {
  const language = useShopLocale();
  const zoneCode = useSelectedCatalogMarket()?.zoneCode ?? "";
  const { data, isPending } = useQuery({
    queryKey: ["website-form", formKey, zoneCode, language],
    queryFn: () => fetchWebsiteForm(formKey, zoneCode, language),
    enabled: Boolean(zoneCode && formKey),
    // What is typed must not meet another version of the form half way.
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });
  return { form: data ?? null, waiting: isPending, zoneCode };
}
