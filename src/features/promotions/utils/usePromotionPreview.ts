"use client";

import { useSyncExternalStore } from "react";
import { promotionPreviewToken } from "./promotionPreview";

const noSubscribe = () => () => {};

/**
 * The preview token for components: null while hydrating (matches the server), then the tab's
 * token, so query keys and "use the server copy" choices switch after hydration.
 */
export function usePromotionPreview(): string | null {
  return useSyncExternalStore(noSubscribe, promotionPreviewToken, () => null);
}
