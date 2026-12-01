"use client";

import { useEffect } from "react";
import { reportClientError } from "@/lib/observability/reportClientError";
import { CrashFallback, StorefrontShell } from "@brand-ui/client";

export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  /**
   * Re-fetches and re-renders the page. F55: "Try again" used `reset()`, which only re-renders
   * what already failed (Next's docs: without re-fetching), so after a server-side failure such as
   * the shop API being unreachable the button did nothing.
   */
  retry: () => void;
}) {
  useEffect(() => {
    reportClientError(error, { boundary: "route", digest: error.digest });
  }, [error]);

  return (
    <StorefrontShell>
      <CrashFallback onRetry={retry} />
    </StorefrontShell>
  );
}
