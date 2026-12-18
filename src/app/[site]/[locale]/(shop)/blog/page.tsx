import type { Metadata } from "next";
import { BlogListing, blogListingMetadata } from "@/features/blog/routes/blogListingRoute";

/**
 * /blog (page 1). Page 2+ (`/blog?page=N`) is served from `p/[page]`. Kept 5 minutes like the
 * other listings; a publish, edit or unpublish refreshes it at once (backend site refresh, G1132).
 */
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return blogListingMetadata(1);
}

export default function BlogPage() {
  return <BlogListing page={1} />;
}
