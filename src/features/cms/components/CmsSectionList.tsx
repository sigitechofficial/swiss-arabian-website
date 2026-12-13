import type { CmsSection } from "../types/cmsHome.types";
import { buildLinkContextFromSections } from "../utils/buildLinkContext";
import { renderCmsSections } from "../registry/sectionRegistry";
import { fillContentData, type ContentTokenValues } from "../utils/contentTokens";

type CmsSectionListProps = {
  sections: CmsSection[];
  logUnknown?: boolean;
  /**
   * The market's values for `{deliveryDays}` / `{freeDeliveryThreshold}` in section text (B13-4):
   * a sentence naming one the market lacks is left out, so the token never reaches a shopper.
   */
  tokens?: ContentTokenValues;
};

/** Shared renderer for published Homepage and Draft preview. */
export function CmsSectionList({ sections: written, logUnknown, tokens = {} }: CmsSectionListProps) {
  const sections = written.map((section) => ({ ...section, data: fillContentData(section.data, tokens) }));
  const linkContext = buildLinkContextFromSections(sections);
  const nodes = renderCmsSections(sections, { linkContext, logUnknown });
  if (!nodes.length) return null;
  return <>{nodes}</>;
}
