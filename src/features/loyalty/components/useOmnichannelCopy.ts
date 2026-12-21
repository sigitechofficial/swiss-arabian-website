"use client";

import { useMemo } from "react";
import type { MessageKey } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { OMNICHANNEL_COPY_NAMES, type OmnichannelCopyName } from "../types/omnichannel";

type OmnichannelCopy = Record<OmnichannelCopyName, string>;

/** The store rewards texts in the page's language (`loyalty.omni.<name>` in `src/messages`). */
export function useOmnichannelCopy(): OmnichannelCopy {
  const t = useShopCopy();
  return useMemo(
    () =>
      Object.fromEntries(
        OMNICHANNEL_COPY_NAMES.map((name) => [name, t(`loyalty.omni.${name}` as MessageKey)]),
      ) as OmnichannelCopy,
    [t],
  );
}
