import {
  SitePageRouteBase,
  type SitePagePreviewInfo,
  type SitePageRouteProps,
} from "@/features/site-pages/sitePageRouteBase";
import { intlLocale } from "@/lib/i18n/locales";
import { sapilTranslator } from "../../i18n/server";
import { SapilFormPage } from "./SapilFormPage";
import { SapilSitePage } from "./SapilSitePage";
import type { D2PolicyViewProps } from "@/features/site-pages/sitePageRouteBase";
import { SapilPolicyV2 } from "../../components/policies/SapilPolicyV2";
import { V2ShopFrame } from "../../v2/shop/V2ShopFrame";

/** The v2 policy pages (Design 2) inside the one v2 header and footer, as every v2 page (owner 2026-12-30). */
function SapilPolicyV2Framed(props: D2PolicyViewProps) {
  return (
    <V2ShopFrame>
      <SapilPolicyV2 {...props} />
    </V2ShopFrame>
  );
}

/** Admin preview notice, in Sapil's wording and look (butter band above the page). */
async function SapilSitePagePreviewNotice({ preview }: { preview: SitePagePreviewInfo }) {
  const { locale, t } = await sapilTranslator();
  const state =
    preview.status === "SCHEDULED" && preview.effectiveFrom
      ? t("content.previewScheduled", {
          date: new Date(preview.effectiveFrom).toLocaleString(intlLocale(locale), {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "UTC",
          }),
        })
      : preview.status === "ACTIVE"
        ? t("content.previewLive")
        : t("content.previewNotLive");
  return (
    <div
      role="status"
      className="bg-sapil-p-butter text-sapil-ink px-sapil-gut py-[10px] text-center text-[13px] font-[500]"
    >
      {t("content.previewVersion", { number: preview.number, label: preview.label })} · {state}.{" "}
      {t("content.previewHidden")}
    </div>
  );
}

/** Sapil's /pages/[handle] and /policies/[handle]: shared loading, Sapil's view. */
export function SapilSitePageRoute(props: SitePageRouteProps) {
  // Design 2 (Website → Page designs): Sapil's v2 policy pages; Design 1 stays the default.
  return (
    <SitePageRouteBase
      {...props}
      View={SapilSitePage}
      FormView={SapilFormPage}
      PreviewNotice={SapilSitePagePreviewNotice}
      D2PolicyView={SapilPolicyV2Framed}
    />
  );
}
