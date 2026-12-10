import { PageLoading } from "@brand-ui";

/**
 * Shown the moment a link to a page in this section is tapped, while the new page renders on the
 * server; the header and footer stay (UAE-G850: taps gave no sign of life for 2 to 4 seconds).
 * Next's loading convention also lets these dynamic pages be partly prefetched.
 */
export default function Loading() {
  return <PageLoading labelKey="page" fill />;
}
