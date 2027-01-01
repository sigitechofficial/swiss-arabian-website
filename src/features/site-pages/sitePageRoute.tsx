import { intlLocale } from "@/lib/i18n/locales";
import { getTranslator } from "@/lib/i18n/messages";
import { routeLocale } from "@/lib/i18n/routeLocale";
import { FormTextPage } from "./components/FormTextPage";
import { SitePageView } from "./components/SitePageView";
import {
  SitePageRouteBase,
  type SitePagePreviewInfo,
  type SitePageRouteProps,
} from "./sitePageRouteBase";

export { sitePageMetadata } from "./sitePageRouteBase";

/** Admin preview banner (Swiss Arabian), in the page's language (staff read it on the shopper page). */
async function SitePagePreviewNotice({ preview }: { preview: SitePagePreviewInfo }) {
  const locale = await routeLocale();
  const t = await getTranslator(locale);
  const state =
    preview.status === "SCHEDULED" && preview.effectiveFrom
      ? t("sitePage.previewScheduled", {
          date: new Date(preview.effectiveFrom).toLocaleString(intlLocale(locale), {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "UTC",
          }),
        })
      : preview.status === "ACTIVE"
        ? t("sitePage.previewLive")
        : t("sitePage.previewNotLive");
  return (
    <div
      role="status"
      className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900"
    >
      {t("sitePage.previewVersion", { number: preview.number, label: preview.label })} · {state}.{" "}
      {t("sitePage.previewHidden")}
    </div>
  );
}

/** Swiss Arabian's /pages/[handle] and /policies/[handle] (logic in sitePageRouteBase). */
export function SitePageRoute(props: SitePageRouteProps) {
  return (
    <SitePageRouteBase
      {...props}
      View={SitePageView}
      FormView={FormTextPage}
      PreviewNotice={SitePagePreviewNotice}
    />
  );
}
