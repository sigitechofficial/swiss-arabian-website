import type { ReactNode } from "react";

/** A brand with one design for its account pages: they are drawn as they are (brand UI contract `AccountDesignFrame`). */
export function PlainAccountFrame({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
