"use client";

import { NotFoundView, StorefrontShell } from "@brand-ui/client";
import { NotFoundMarker } from "@/components/layout/NotFoundMarker";

/** Not found, in the brand's chrome (the content says which market was searched). */
export default function NotFound() {
  return (
    <StorefrontShell>
      <NotFoundMarker />
      <NotFoundView />
    </StorefrontShell>
  );
}
