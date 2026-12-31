import type { ReactNode } from "react";
import { pageDesignOrFirst } from "@/lib/site/pageDesigns";
import { V2AccountFrame } from "../../v2/shop/V2AccountFrame";

/** Sapil's account pages (`AccountDesignFrame`): Design 2 (v2 frame and look) when the market chooses it. */
export async function SapilAccountDesignFrame({ children }: { children: ReactNode }) {
  if ((await pageDesignOrFirst("account")) === 2) return <V2AccountFrame>{children}</V2AccountFrame>;
  return <>{children}</>;
}
